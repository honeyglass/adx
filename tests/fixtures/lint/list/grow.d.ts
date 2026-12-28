export type Grow<Value> = { [key: string]: Grow<Value[]> };
export type Swap<First, Second> = { [key: string]: Second | Swap<First[], First> };
