#!/usr/bin/env python3
"""Apply every Supabase migration to a throwaway local Postgres and check what the migrations promise.

P-08 and L-29 (111th and 112th runs). Nothing here touches gas-dev or gas-prod: the database lives in a temporary
directory, listens only on a Unix socket, and is deleted at the end. Needs the PostgreSQL 16 binaries (installed in
the cloud image) and a `postgres` system user; run as root from the repository root:

    python3 scripts/pg-migration-check.py

Checks, all with synthetic ids:
  1. Ten concurrent ai_hold calls, each keeping its transaction open for 0.3 s, never pass the monthly ceiling.
  2. The same for the all-accounts daily ceiling.
  3. Residents (authenticated) and anon cannot run ai_hold or ai_day_spend_all, or write ai_usage.
  4. service_role may correct a hold's tokens and cost, not its user.
  5. profiles.updated_at is set by the server on update and cannot be written by the resident.
  6. C-14: the request-cap ai_hold lets ten concurrent calls pass only up to the cap, counts per resident and per UTC
     day, and is closed to residents and anon.
  7. C-08: deleting an account removes its profile but keeps its ai_usage rows with user_id null; they still count
     toward the all-accounts daily ceiling (ai_day_spend_all and ai_hold), and no resident can read them.
  8. C-31a: evaluation holds (ai_hold_eval) write rows with user_id null that count toward the all-accounts daily
     ceiling; ten concurrent ones never pass it; a resident's hold sees them; they are refused at the ceiling; the
     server can settle them; anon and residents cannot run ai_hold_eval; ai_hold still refuses a null user.
  9. C-14a: only the seven-argument (request-capped) ai_hold exists; a six-argument call fails.
 10. C-08c: de-linked usage rows are purged after their UTC day; resident rows and today's rows stay.
"""
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

BIN = "/usr/lib/postgresql/16/bin"
MIGRATIONS = os.path.join("supabase", "migrations")
PORT = "54329"
USER_A = "00000000-0000-4000-8000-00000000a001"
USER_B = "00000000-0000-4000-8000-00000000b002"
USER_C = "00000000-0000-4000-8000-00000000c003"
USER_D = "00000000-0000-4000-8000-00000000d004"
USER_E = "00000000-0000-4000-8000-00000000e005"
USER_F = "00000000-0000-4000-8000-00000000f006"

# The parts of Supabase the migrations rely on: its three API roles, auth.users and auth.uid().
SUPABASE_STUB = """
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select (nullif(current_setting('request.jwt.claims', true), '')::json->>'sub')::uuid $$;
grant usage on schema public, auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
"""


def run(args, **kw):
    return subprocess.run(["runuser", "-u", "postgres", "--", *args], capture_output=True, text=True, **kw)


def main() -> int:
    if not os.path.isdir(BIN):
        print(f"skipped: no PostgreSQL 16 binaries at {BIN}")
        return 0
    tmp = tempfile.mkdtemp(prefix="gas-pg-")
    shutil.chown(tmp, "postgres", "postgres")
    data, sock = os.path.join(tmp, "data"), tmp
    failures: list[str] = []

    def psql(sql: str, check: bool = True) -> subprocess.CompletedProcess:
        r = run([f"{BIN}/psql", "-h", sock, "-p", PORT, "-d", "postgres", "-X", "-q", "-t", "-A",
                 "-v", "ON_ERROR_STOP=1", "-c", sql])
        if check and r.returncode != 0:
            raise RuntimeError(r.stderr.strip())
        return r

    def expect(name: str, ok: bool, detail: str = "") -> None:
        print(f"{'ok  ' if ok else 'FAIL'} {name}{(': ' + detail) if detail else ''}")
        if not ok:
            failures.append(name)

    try:
        r = run([f"{BIN}/initdb", "-D", data, "-A", "trust", "-U", "postgres"])
        if r.returncode != 0:
            print(r.stderr)
            return 1
        r = run([f"{BIN}/pg_ctl", "-D", data, "-w", "-l", os.path.join(tmp, "log"),
                 "-o", f"-k {sock} -p {PORT} -c listen_addresses=''", "start"])
        if r.returncode != 0:
            print(r.stderr)
            return 1
        psql(SUPABASE_STUB)
        files = sorted(f for f in os.listdir(MIGRATIONS) if f.endswith(".sql"))
        for f in files:
            with open(os.path.join(MIGRATIONS, f), encoding="utf8") as fh:
                psql(fh.read())
        print(f"applied {len(files)} migrations: {', '.join(files)}")

        psql(f"insert into auth.users values ('{USER_A}'), ('{USER_B}');")
        # 1. Monthly ceiling: $14.80 already spent; each hold is $0.05 against $15, so exactly 4 fit.
        psql(f"insert into public.ai_usage (user_id, task, model, cost_usd) values ('{USER_A}', 'seed', 'm', 14.80);")
        hold_a = (f"begin; set local role service_role; "
                  f"select allowed from public.ai_hold('{USER_A}', 'case-build', 'm', 0.05, 15, 1000, 1000); "
                  f"select pg_sleep(0.3); commit;")
        with ThreadPoolExecutor(max_workers=10) as ex:
            outs = list(ex.map(lambda _: psql(hold_a).stdout, range(10)))
        allowed = sum(1 for o in outs if o.splitlines() and o.splitlines()[0] == "t")
        total = psql(f"select sum(cost_usd) from public.ai_usage where user_id = '{USER_A}';").stdout.strip()
        expect("1. ten concurrent holds against the monthly ceiling: 4 allowed, total $15.00", allowed == 4 and
               float(total) <= 15.0, f"{allowed} allowed, total ${total}")

        # 2. Daily ceiling across accounts: today's total is now $15.00; a $15.10 ceiling leaves room for 2 holds.
        hold_b = (f"begin; set local role service_role; "
                  f"select allowed from public.ai_hold('{USER_B}', 'case-build', 'm', 0.05, 15, 15.10, 1000); "
                  f"select pg_sleep(0.3); commit;")
        with ThreadPoolExecutor(max_workers=10) as ex:
            outs = list(ex.map(lambda _: psql(hold_b).stdout, range(10)))
        allowed = sum(1 for o in outs if o.splitlines() and o.splitlines()[0] == "t")
        day = psql("select sum(cost_usd) from public.ai_usage;").stdout.strip()
        expect("2. ten concurrent holds against the daily ceiling: 2 allowed, day total $15.10", allowed == 2 and
               float(day) <= 15.10 + 1e-9, f"{allowed} allowed, day ${day}")
        scope = psql(f"set role service_role; select scope from public.ai_hold('{USER_B}', 'x', 'm', 0.05, 15, 15.10, 1000);")
        expect("2b. the refusal names the day", scope.stdout.strip().splitlines()[-1] == "day", scope.stdout.strip())

        # 3. Residents and anon cannot hold, read the day total, or write ai_usage.
        for role in ("authenticated", "anon"):
            for sql in (f"select * from public.ai_hold('{USER_A}', 'x', 'm', 0, 15, 15, 60)",
                        "select public.ai_day_spend_all()",
                        f"insert into public.ai_usage (user_id, task, model, cost_usd) values ('{USER_A}', 'x', 'm', 0)",
                        "update public.ai_usage set cost_usd = 0"):
                r = psql(f"set role {role}; {sql};", check=False)
                expect(f"3. {role} refused: {sql.split(' public.')[0]} {sql.split('public.')[1][:14]}",
                       r.returncode != 0 and "permission denied" in r.stderr, r.stderr.strip()[:80])

        # 4. service_role corrects a hold's cost, not its user.
        r = psql(f"set role service_role; update public.ai_usage set cost_usd = 0.01, output_tokens = 5 "
                 f"where user_id = '{USER_B}' and task = 'case-build' and id = (select max(id) from public.ai_usage);",
                 check=False)
        expect("4. service_role may correct a hold's tokens and cost", r.returncode == 0, r.stderr.strip()[:80])
        r = psql(f"set role service_role; update public.ai_usage set user_id = '{USER_A}';", check=False)
        expect("4b. service_role may not move a row to another user", r.returncode != 0 and
               "permission denied" in r.stderr, r.stderr.strip()[:80])

        # 5. profiles.updated_at: set by the server, not writable by the resident.
        psql(f"insert into public.profiles (id, updated_at) values ('{USER_A}', '2000-01-01');")
        claims = f"set request.jwt.claims = '{{\"sub\": \"{USER_A}\", \"role\": \"authenticated\"}}'; set role authenticated;"
        psql(f"{claims} update public.profiles set training_year = 2 where id = '{USER_A}';")
        after = psql(f"select updated_at > now() - interval '1 minute', training_year from public.profiles "
                     f"where id = '{USER_A}';").stdout.strip()
        expect("5. a resident's update sets updated_at on the server", after == "t|2", after)
        r = psql(f"{claims} update public.profiles set updated_at = '1999-01-01' where id = '{USER_A}';", check=False)
        expect("5b. a resident cannot write updated_at", r.returncode != 0 and "permission denied" in r.stderr,
               r.stderr.strip()[:80])
        r = psql(f"{claims} update public.profiles set role = 'pd' where id = '{USER_A}';", check=False)
        expect("5c. a resident cannot change their role", r.returncode != 0 and "permission denied" in r.stderr,
               r.stderr.strip()[:80])

        # 6. C-14: the per-resident daily request cap. USER_C has one call from just before today (UTC) and one from
        # today; with a cap of 4, ten concurrent holds leave exactly 3 more through. Ceilings are high so only the cap
        # decides.
        psql(f"insert into auth.users values ('{USER_C}'), ('{USER_D}');")
        psql(f"insert into public.ai_usage (user_id, task, model, cost_usd, created_at) values "
             f"('{USER_C}', 'seed', 'm', 0.01, "
             f"date_trunc('day', now() at time zone 'utc') at time zone 'utc' - interval '1 second'), "
             f"('{USER_C}', 'seed', 'm', 0.01, now());")
        cap = (f"begin; set local role service_role; "
               f"select allowed from public.ai_hold('{USER_C}', 'case-build', 'm', 0.01, 1000, 1000, 4); "
               f"select pg_sleep(0.3); commit;")
        with ThreadPoolExecutor(max_workers=10) as ex:
            outs = list(ex.map(lambda _: psql(cap).stdout, range(10)))
        allowed = sum(1 for o in outs if o.splitlines() and o.splitlines()[0] == "t")
        today = psql(f"select count(*) from public.ai_usage where user_id = '{USER_C}' and created_at >= "
                     f"date_trunc('day', now() at time zone 'utc') at time zone 'utc';").stdout.strip()
        expect("6. ten concurrent holds against a cap of 4 with 1 call today: 3 allowed, 4 rows today",
               allowed == 3 and today == "4", f"{allowed} allowed, {today} today")
        r = psql(f"set role service_role; select allowed, scope, hold_id is null "
                 f"from public.ai_hold('{USER_C}', 'x', 'm', 0.01, 1000, 1000, 4);")
        expect("6b. the refusal names requests and writes no row", r.stdout.strip().splitlines()[-1] == "f|requests|t",
               r.stdout.strip())
        r = psql(f"set role service_role; select allowed from public.ai_hold('{USER_D}', 'x', 'm', 0.01, 1000, 1000, 4);")
        expect("6c. another resident is not counted against USER_C's cap", r.stdout.strip().splitlines()[-1] == "t",
               r.stdout.strip())
        r = psql(f"set role service_role; select allowed from public.ai_hold('{USER_D}', 'x', 'm', 0.01, 1000, 1000, 0);",
                 check=False)
        expect("6d. a cap below 1 is refused as a bad argument", r.returncode != 0 and "bad arguments" in r.stderr,
               r.stderr.strip()[:80])
        for role in ("authenticated", "anon"):
            r = psql(f"set role {role}; select * from public.ai_hold('{USER_C}', 'x', 'm', 0, 15, 15, 60);", check=False)
            expect(f"6e. {role} refused: request-cap ai_hold", r.returncode != 0 and "permission denied" in r.stderr,
                   r.stderr.strip()[:80])
        # 7. C-08: deleting an account keeps its usage rows, without the account, for the daily ceiling.
        psql(f"insert into auth.users values ('{USER_E}');")
        psql(f"insert into public.profiles (id) values ('{USER_E}');")
        psql(f"insert into public.ai_usage (user_id, task, model, cost_usd) values "
             f"('{USER_E}', 'case-build', 'm', 0.50), ('{USER_E}', 'case-build', 'm', 0.25);")
        ids = psql(f"select string_agg(id::text, ',' order by id) from public.ai_usage "
                   f"where user_id = '{USER_E}';").stdout.strip()
        before = psql("set role service_role; select public.ai_day_spend_all();").stdout.strip().splitlines()[-1]
        psql(f"delete from auth.users where id = '{USER_E}';")
        kept = psql(f"select count(*), count(*) filter (where user_id is null), coalesce(sum(cost_usd), 0) "
                    f"from public.ai_usage where id in ({ids});").stdout.strip()
        profile = psql(f"select count(*) from public.profiles where id = '{USER_E}';").stdout.strip()
        expect("7. a deleted account's 2 usage rows stay with user_id null ($0.75); its profile is gone",
               kept == "2|2|0.750000" and profile == "0", f"rows|null|sum {kept}, profiles {profile}")
        after = psql("set role service_role; select public.ai_day_spend_all();").stdout.strip().splitlines()[-1]
        expect("7b. ai_day_spend_all still counts them", float(after) == float(before), f"before {before}, after {after}")
        # A ceiling that fits one more $0.01 call only if the kept $0.75 were left out of the day sum.
        ceiling = float(before) - 0.75 + 0.015
        for name, call in (("seven-argument", f"public.ai_hold('{USER_D}', 'x', 'm', 0.01, 1000, {ceiling}, 1000)"),):
            # Rolled back, so a hold one version lets through cannot change what the other version sees.
            r = psql(f"begin; set local role service_role; select allowed, scope from {call}; rollback;")
            expect(f"7c. {name} ai_hold counts them toward the day ceiling", r.stdout.strip().splitlines()[-1] == "f|day",
                   r.stdout.strip())
        for who in (USER_D, USER_E):
            c = f"set request.jwt.claims = '{{\"sub\": \"{who}\", \"role\": \"authenticated\"}}'; set role authenticated;"
            r = psql(f"{c} select count(*) from public.ai_usage where user_id is null or id in ({ids});")
            expect(f"7d. resident {who[-4:]} reads none of the kept rows", r.stdout.strip().splitlines()[-1] == "0",
                   r.stdout.strip())
        r = psql(f"set role service_role; update public.ai_usage set user_id = '{USER_D}' where id in ({ids});",
                 check=False)
        expect("7e. service_role may not give the kept rows an owner", r.returncode != 0 and
               "permission denied" in r.stderr, r.stderr.strip()[:80])

        # 8. C-31a: the evaluation's hold. Today's total is D; a ceiling of D + $0.10 leaves room for exactly 2 holds of
        # $0.05, whoever makes them.
        day = float(psql("select coalesce(sum(cost_usd), 0) from public.ai_usage where created_at >= "
                         "date_trunc('day', now() at time zone 'utc') at time zone 'utc';").stdout.strip())
        ceiling = round(day + 0.10, 6)
        nulls_before = int(psql("select count(*) from public.ai_usage where user_id is null;").stdout.strip())
        ev = (f"begin; set local role service_role; "
              f"select allowed from public.ai_hold_eval('case-build-eval', 'm', 0.05, {ceiling}); "
              f"select pg_sleep(0.3); commit;")
        with ThreadPoolExecutor(max_workers=10) as ex:
            outs = list(ex.map(lambda _: psql(ev).stdout, range(10)))
        allowed = sum(1 for o in outs if o.splitlines() and o.splitlines()[0] == "t")
        rows = psql("select count(*), count(*) filter (where task = 'case-build-eval') from public.ai_usage "
                    "where user_id is null;").stdout.strip()
        expect("8. ten concurrent evaluation holds against the daily ceiling: 2 allowed, 2 rows with user_id null",
               allowed == 2 and rows == f"{nulls_before + 2}|2", f"{allowed} allowed, null|eval rows {rows}")
        total = psql("set role service_role; select public.ai_day_spend_all();").stdout.strip().splitlines()[-1]
        expect("8b. ai_day_spend_all counts the evaluation holds", abs(float(total) - ceiling) < 1e-9,
               f"day ${total}, ceiling ${ceiling}")
        r = psql(f"set role service_role; select allowed, scope, hold_id is null "
                 f"from public.ai_hold_eval('case-build-eval', 'm', 0.000001, {ceiling});")
        expect("8c. at the ceiling an evaluation hold is refused with scope day and writes no row",
               r.stdout.strip().splitlines()[-1] == "f|day|t", r.stdout.strip())
        # A resident's hold sees the evaluation's spend: a ceiling of D + $0.015 fits a $0.01 hold only if the $0.10 of
        # evaluation rows were left out of the day sum.
        psql(f"insert into auth.users values ('{USER_F}');")
        resident = round(day + 0.015, 6)
        for name, call in (("seven-argument", f"public.ai_hold('{USER_F}', 'x', 'm', 0.01, 1000, {resident}, 1000)"),):
            r = psql(f"begin; set local role service_role; select allowed, scope from {call}; rollback;")
            expect(f"8d. {name} ai_hold counts the evaluation holds toward the day ceiling",
                   r.stdout.strip().splitlines()[-1] == "f|day", r.stdout.strip())
        # The server settles an evaluation row to the real cost (id and user_id is null), as case-build does.
        r = psql("set role service_role; update public.ai_usage set cost_usd = 0.01, output_tokens = 7 "
                 "where id = (select max(id) from public.ai_usage where task = 'case-build-eval') and user_id is null "
                 "returning cost_usd;", check=False)
        expect("8e. service_role settles an evaluation hold to the real cost", r.returncode == 0 and
               r.stdout.strip().splitlines()[-1] == "0.010000", (r.stdout + r.stderr).strip()[:80])
        r = psql(f"set role service_role; select allowed from public.ai_hold_eval('case-build-eval', 'm', 0.04, {ceiling});")
        expect("8f. the settled-down cost frees room for the next evaluation hold",
               r.stdout.strip().splitlines()[-1] == "t", r.stdout.strip())
        for role in ("authenticated", "anon"):
            r = psql(f"set role {role}; select * from public.ai_hold_eval('case-build-eval', 'm', 0, 1000);",
                     check=False)
            expect(f"8g. {role} refused: ai_hold_eval", r.returncode != 0 and "permission denied" in r.stderr,
                   r.stderr.strip()[:80])
        r = psql("set role service_role; select * from public.ai_hold_eval(null, 'm', 0.01, 1000);", check=False)
        expect("8h. a missing task is refused as a bad argument", r.returncode != 0 and "bad arguments" in r.stderr,
               r.stderr.strip()[:80])
        for name, call in (("seven-argument", "public.ai_hold(null, 'x', 'm', 0.01, 1000, 1000, 60)"),):
            r = psql(f"set role service_role; select * from {call};", check=False)
            expect(f"8i. {name} ai_hold still refuses a null user", r.returncode != 0 and "bad arguments" in r.stderr,
                   r.stderr.strip()[:80])
        # 9. C-14a: the six-argument ai_hold (no request cap) is gone; only the capped overload can be called.
        r = psql("select string_agg(pg_get_function_identity_arguments(oid), ' / ') from pg_proc "
                 "where proname = 'ai_hold' and pronamespace = 'public'::regnamespace;")
        expect("9. only the seven-argument ai_hold exists", r.stdout.strip().splitlines()[-1].count("p_day_requests") == 1
               and " / " not in r.stdout, r.stdout.strip()[:160])
        r = psql(f"set role service_role; select * from public.ai_hold('{USER_D}', 'x', 'm', 0.01, 1000, 1000);",
                 check=False)
        expect("9b. a six-argument call fails (no uncapped path)", r.returncode != 0 and "does not exist" in r.stderr,
               r.stderr.strip()[:80])
        # 10. C-08c: de-linked usage rows (no account) are purged once their UTC day is over; today's stay, and rows
        #     with an account are never touched, whatever their age.
        psql(f"insert into public.ai_usage (user_id, task, model, cost_usd, created_at) values "
             f"(null, 'old-delinked', 'm', 0.5, now() - interval '2 days'), "
             f"('{USER_F}', 'old-resident', 'm', 0.5, now() - interval '2 days');")
        today_null = psql("select count(*) from public.ai_usage where user_id is null and created_at >= "
                          "date_trunc('day', now() at time zone 'utc') at time zone 'utc';").stdout.strip()
        r = psql("select public.ai_usage_purge_delinked();", check=False)
        left = psql("select count(*) filter (where task = 'old-delinked'), count(*) filter (where task = 'old-resident'), "
                    "count(*) filter (where user_id is null and created_at >= date_trunc('day', now() at time zone 'utc') "
                    "at time zone 'utc') from public.ai_usage;").stdout.strip()
        expect("10. the owner's purge removes an old de-linked row, keeps an old resident row and today's de-linked rows",
               r.returncode == 0 and left == f"0|1|{today_null}", f"{(r.stdout + r.stderr).strip()[-60:]} left {left}")
        # The boundary itself (reviews of 9cd6679 and f0524e7): one second either side of today's UTC midnight, in one
        # transaction so now() cannot cross midnight between the insert, the purge and the count.
        edge = psql("begin; insert into public.ai_usage (user_id, task, model, cost_usd, created_at) values "
                    "(null, 'edge-yesterday', 'm', 0.5, date_trunc('day', now() at time zone 'utc') at time zone 'utc' - interval '1 second'), "
                    "(null, 'edge-today', 'm', 0.5, date_trunc('day', now() at time zone 'utc') at time zone 'utc' + interval '1 second'); "
                    "select public.ai_usage_purge_delinked(); "
                    "select count(*) filter (where task = 'edge-yesterday'), count(*) filter (where task = 'edge-today') "
                    "from public.ai_usage; commit;").stdout.strip().splitlines()
        edge = next((l for l in edge if "|" in l), "")
        expect("10c. a de-linked row one second before today's UTC midnight goes; one second after it stays",
               edge == "0|1", f"left {edge}")
        for role in ("authenticated", "anon", "service_role"):
            r = psql(f"set role {role}; select public.ai_usage_purge_delinked();", check=False)
            expect(f"10b. {role} refused: ai_usage_purge_delinked", r.returncode != 0 and "permission denied" in r.stderr,
                   r.stderr.strip()[:80])
    finally:
        run([f"{BIN}/pg_ctl", "-D", data, "-m", "immediate", "stop"])
        shutil.rmtree(tmp, ignore_errors=True)

    print(f"{'all checks passed' if not failures else str(len(failures)) + ' failed: ' + '; '.join(failures)}")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
