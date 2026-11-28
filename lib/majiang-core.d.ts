declare module "@kobalab/majiang-core" {
  type Result = { fu?: number; fanshu?: number; damanguan?: number; defen: number; hupai?: { name: string; fanshu: number | string }[] };
  const Majiang: {
    Shoupai: { fromString(value: string): { zimo(tile: string): void } };
    rule(options: Record<string, unknown>): Record<string, unknown>;
    Util: {
      hule_param(options: Record<string, unknown>): unknown;
      hule(hand: unknown, win: string | null, options: unknown): Result | undefined;
    };
  };
  export default Majiang;
}
