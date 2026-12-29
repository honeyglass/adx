export type Token = { type: 'Word' | 'Assignment' | 'Redirect'; side: 'left' | 'right' };
export type TokenType = Token['type'];
export type TokenValue = 'string' | 'number' | 'boolean';
