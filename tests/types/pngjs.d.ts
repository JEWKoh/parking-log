// pngjs 7 ships no types and the project pins no @types package. Only what the icon tests use.
declare module 'pngjs' {
  export class PNG {
    static sync: {
      read(buffer: Buffer): { width: number; height: number; data: Buffer };
    };
  }
}
