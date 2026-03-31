import PARSER_STATES from "./const/PARSER_STATES.const";

/**
 *  @typedef {Object} FormMultipartField
 *  @property {Buffer} name
 *  @property {Buffer[]} chunks
 *  @property {Buffer} [filename]
 *  @property {Buffer} [mimetype]
 */

class FormMultipartParser {
  /** @type {FormMultipartField[]} */
  fields;

  constructor() {
    this.#offset = 0;
    this.#state = PARSER_STATES.PARSE_START;
    this.fields = [];
  };
  /**
   *  @param {Buffer} buffer
   *  @returns {void}
   */
  parse(buffer) {
    this.#offset = 0;

    if(!this.#hasBoundaryHash()) {
      this.#boundaryHash = this.#parseWebKitFormBoundary(buffer);
    }

    while(!this.#isEnd(buffer)) {
      switch(this.#state) {
        case PARSER_STATES.PARSE_START:
          if(this.#isWebKitFormBoundaryHeader(buffer)) {
            this.#state = PARSER_STATES.PARSE_HEADER;
          } else {
            this.#state = PARSER_STATES.PARSE_BODY;
          }
        break;
        case PARSER_STATES.PARSE_HEADER:
          this.#offset += 80;
          const formMultipartField = this.#parseWebKitFormBoundaryHeader(buffer);

          this.fields.push(formMultipartField);
          this.#state = PARSER_STATES.PARSE_BODY;
        break;
        case PARSER_STATES.PARSE_BODY:
          const currentFormMultipartField = this.fields[this.fields.length - 1];
          
          if(!currentFormMultipartField) {
            throw new TypeError("Can not parse a body of unknown field!");
          }

          const chunkBuffer = this.#parseWebKitFormBoundaryBody(buffer);

          currentFormMultipartField.chunks.push(chunkBuffer);
          this.#state = PARSER_STATES.PARSE_START;
        break;
      }
    }
  };
  /**
   *  @param {Buffer} buffer
   *  @returns {boolean}
   */
  #isEnd(buffer) {
    return (this.#offset + 44) >= buffer.length;
  };
  /**
   *  @param {Buffer} buffer
   *  @returns {boolean}
   */
  #isWebKitFormBoundaryHeader(buffer) {
    return(
      buffer[0 + this.#offset] === 45 &&
      buffer[1 + this.#offset] === 45 &&
      buffer[2 + this.#offset] === 45 &&
      buffer[3 + this.#offset] === 45 &&
      buffer[4 + this.#offset] === 45 &&
      buffer[5 + this.#offset] === 45 &&
      buffer[6 + this.#offset] === 87
    );
  };
  /**
   *  @returns {boolean}
   */
  #hasBoundaryHash() {
    return !!this.#boundaryHash;
  };
  /**
   *  @param {Buffer} buffer
   *  @returns {Buffer}
   */
  #parseWebKitFormBoundary(buffer) {
    return buffer.subarray(this.#offset + 24, this.#offset + 40);
  };
  /**
   *  @param {Buffer} buffer
   *  @returns {FormMultipartField}
   */
  #parseWebKitFormBoundaryHeader(buffer) {
    const fieldName = buffer.subarray(this.#offset, buffer.indexOf(34, this.#offset));
    this.#offset += fieldName.length + 1; // skip name of the field and "

    let fieldFilename;
    let fieldMimetype;

    // If true than parse filename
    if(buffer[this.#offset] === 59) {
      this.#offset += 12; // skip ; filename="
      fieldFilename = buffer.subarray(this.#offset, buffer.indexOf(34, this.#offset));
      this.#offset += fieldFilename.length + 1; // skip the filename field and "
    }

    this.#offset += 2; // skip \r\n first

    if(buffer[this.#offset] != 13) {
      this.#offset += 14; // skip Content-Type: 
      fieldMimetype = buffer.subarray(this.#offset, buffer.indexOf(13, this.#offset));
      this.#offset += fieldMimetype.length + 4; // skip the content type field and \r\n
    } else {
      this.#offset += 2; // skip \r\n
    }

    return {
      chunks: [],
      name: fieldName,
      filename: fieldFilename,
      mimetype: fieldMimetype
    };
  };
  /**
   *  @param {Buffer} buffer
   *  @returns {Buffer}
   */
  #parseWebKitFormBoundaryBody(buffer) {
    let endOfBuffer = buffer.indexOf(this.#boundaryHash, this.#offset, "ascii");
  
    if(endOfBuffer != -1) {
      endOfBuffer -= 26;
    } else {
      endOfBuffer = buffer.length;
    }

    const chunkBuffer = buffer.subarray(this.#offset, endOfBuffer);

    this.#offset += chunkBuffer.length + 2;

    return chunkBuffer;
  };
  /** @type {Buffer} */
  #boundaryHash;
  /** @type {number} */
  #offset;
  /** @type {number} */
  #state;
};

export default FormMultipartParser;
