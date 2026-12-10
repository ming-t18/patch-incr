export const invert = <A, B>({ fwd, inv }: { fwd: A; inv: B }) => ({
	fwd: inv,
	inv: fwd,
});
