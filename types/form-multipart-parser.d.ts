export type FormMultipartField = {
  name: Buffer
  chunks: Buffer
  filename: Buffer
  mimetype: Buffer
};

export default class FormMultipartParser {
  public fields: FormMultipartField[];

  public parse(buffer: Buffer): void;

  private isEnd(buffer: Buffer): boolean;
  private isWebKitFormBoundaryHeader(buffer: Buffer): boolean;
  private hasBoundaryHash(): boolean;
  private parseWebKitFormBoundary(buffer: Buffer): Buffer;
  private parseWebKitFormBoundaryHeader(buffer: Buffer): FormMultipartField;
  private parseWebKitFormBoundaryBody(buffer: Buffer): Buffer;
  
  private boundaryHash: Buffer | undefined;
  private offset;
  private state;
}
