// Audit the same real screens for accessibility semantics and contrast.
// Keep the generated v1 drug route and the newer drug page in the sample.
exports.routes = [
  "/today",
  "/plan",
  "/log",
  "/log/new-case",
  "/library",
  "/or",
  "/or/tools",
  "/or/crisis/malignant-hyperthermia",
  "/library/setup-lap-chole",
  "/library/rx-morphine",
  "/library/drug-1",
  "/tool/apfel",
  "/capture",
  "/pre-chart",
  "/case/new",
  "/paste-plan",
  "/account",
  "/catalogue", // Y-10: every shared component and state
  "/appstore/calculators",
  "/appstore/pediatric",
  "/appstore/airway",
  "/appstore/references",
  "/appstore/crisis",
  "/appstore/crisis/malignant-hyperthermia",
  "/board",
  "/weekly-review",
  "/library/block-interscalene",
  "/library/block-peng",
];

// A fallback can have perfect contrast and no accessibility errors.
exports.unavailable = (page) =>
  page
    .getByText(/^(Reference unavailable|Tool unavailable)$/)
    .first()
    .isVisible();
