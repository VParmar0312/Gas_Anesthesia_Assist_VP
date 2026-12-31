/** S-888 (93): a number and what it counts, "1 case" and "2 cases". */
export const counted = (n: number, one: string, many = `${one}s`): string => `${n} ${n === 1 ? one : many}`;
