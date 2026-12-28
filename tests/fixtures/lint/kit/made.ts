export class Made {
  readonly parts: unknown[];
  constructor(first: string, second?: string) {
    this.parts = [first, second];
  }
  read(first: unknown, second?: string) {
    return [first, second];
  }
}
