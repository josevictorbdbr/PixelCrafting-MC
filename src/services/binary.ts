/** Resposta binaria de um command: ArrayBuffer, ou lista de numeros se o WebView nao aceitar binario. */
export type BinaryResponse = ArrayBuffer | number[];

export function toBytes(response: BinaryResponse): Uint8Array<ArrayBuffer> {
  return new Uint8Array(response);
}
