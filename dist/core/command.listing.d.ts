export interface Page {
    readonly cursor: string;
    readonly size: number;
}
export interface Listing<Item> {
    items: Item[];
    nextCursor?: string;
    total?: number;
}
