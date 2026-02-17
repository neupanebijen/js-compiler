// Change this to regx based compiler in the future if time allows it.
export default class Lexer {
  static DELIMIT_CHAR = {
    whitespace: [' ', '\n', '\t'], // Characters we truly want to throw away
    syntax: ['(', ')', '{', '}', '[', ']', ';', ',', '.'], // Characters we want to keep
    operator: ['+', '-', '*', '/', '=', '!', '<', '>', '&', '|', '^', '%'],
  };

  static KEYWORDS = [
    // Declarations
    'let',
    'const',
    'var',

    // Control flow (future-proof, safe to tokenize now)
    'if',
    'else',
    'for',
    'while',
    'do',
    'break',
    'continue',
    'return',

    // Functions
    'function',

    // Literals
    'true',
    'false',
    'null',
    'undefined',
  ];

  constructor(code) {
    this.code = code;
    this.cursor = 0;

    this.lexemes = [];
    this.currentCode = '';
    this.type = null;
    this.inString = false;
    this.startOffset = 0;
    this.endOffset = 0;

    this.stringLatch = '';
  }

  // Outside call - The primary function to get the output from the main execution thread.
  getTokens() {
    this.delimit();
    const tokens = this.tokenize();
    return tokens;
  }

  tokenize() {
    const isInteger = /^(0|[1-9]\d*)$/;
    const isIdentifier = /^[A-Za-z_$][A-Za-z0-9_$]*$/;
    const tokens = this.lexemes.map((value) => {
      if (value.type) return value; // return in the token has a type assigned
      if (Lexer.KEYWORDS.includes(value.value)) {
        value.type = 'KEYWORD';
      } else if (isInteger.test(value.value)) {
        value.type = 'NUMBER';
      } else if (isIdentifier.test(value.value)) {
        value.type = 'IDENTIFIER';
      } else {
        console.error('Invalid Input');
        throw new Error(`Invalid code at: ${value.startOffset}`);
      }
      return value;
    });
    return tokens;
  }

  emitLexemes() {
    if (!this.currentCode) {
      console.error('Empty code');
      throw new Error({ msg: 'Empty code' });
      return;
    }

    if (this.startOffset === this.endOffset) {
      console.error('Start and end at the same offset');
      throw new Error({ msg: 'Start and ed at the same offset' });
      return;
    }

    this.lexemes.push({
      type: this.type,
      value: this.currentCode,
      startOffset: this.startOffset,
      endOffset: this.endOffset,
    });
  }

  updateCode(code) {
    if (!code) throw new Error('No code found');
    this.code = code;
    this.cursor = 0;
    this.lexemes = [];
    this.currentCode = '';
    this.type = null;
    this.inString = false;
    this.startOffset = 0;
    this.endOffset = 0;
  }

  peek() {
    return this.code[this.cursor];
  }

  consume() {
    return this.code[this.cursor++]; // this.cursor++ returns the current cursor then increases the current cursor by 1. First return the current value then updates
  }

  // check if whitespace
  delimitWhitespace() {
    if (Lexer.DELIMIT_CHAR.whitespace.includes(this.peek())) {
      if (this.currentCode) {
        this.endOffset = this.cursor; //does this not make the end offset inclusive?
        this.emitLexemes();
      }
      this.currentCode = '';
      this.type = null;
      this.consume();
      return true;
    }
  }

  // check if operator
  delimitOperator() {
    if (Lexer.DELIMIT_CHAR.operator.includes(this.peek())) {
      if (this.currentCode) {
        this.endOffset = this.cursor;
        this.emitLexemes();
        this.currentCode = '';
        this.type = null;
      }
      this.type = 'OPERATOR';

      const validThird = ['===', '!=='];
      const validSecond = [
        '==',
        '!=',
        '<=',
        '>=',
        '&&',
        '||',
        '++',
        '--',
        '**',
        '=>',
        '+=',
        '-=',
        '*=',
        '/=',
        '%=',
        '&=',
        '|=',
        '^=',
        '<<',
        '>>',
      ];

      let second = this.code[this.cursor + 1] || null;
      let third = this.code[this.cursor + 2] || null;

      if (Lexer.DELIMIT_CHAR.operator.includes(second)) {
        //check if the second item is a operator
        const secondMatch = this.peek() + second;
        if (Lexer.DELIMIT_CHAR.operator.includes(third)) {
          // check if the third item is a operator
          const thirdMatch = secondMatch + third;
          if (validThird.includes(thirdMatch)) {
            this.startOffset = this.cursor;
            this.currentCode += this.consume();
            this.currentCode += this.consume();
            this.currentCode += this.consume();
            this.endOffset = this.cursor;
            this.emitLexemes();
            this.currentCode = '';
            this.type = null;
            return true;
          }
        }

        if (validSecond.includes(secondMatch)) {
          this.startOffset = this.cursor;
          this.currentCode += this.consume();
          this.currentCode += this.consume();
          this.endOffset = this.cursor;
          this.emitLexemes();
          this.currentCode = '';
          this.type = null;
          return true;
        }
      }

      this.startOffset = this.cursor;
      this.currentCode = this.consume();
      this.endOffset = this.cursor;
      this.emitLexemes();
      this.currentCode = '';
      this.type = null;

      return true;
    }
  }

  //check if a syntax
  delimitSyntax() {
    if (Lexer.DELIMIT_CHAR.syntax.includes(this.peek())) {
      if (this.currentCode) {
        this.endOffset = this.cursor;
        this.emitLexemes();
        this.currentCode = '';
        this.type = null;
      }
      this.type = 'PUNCTUATION';
      this.startOffset = this.cursor;
      this.currentCode = this.currentCode + this.consume();

      if (this.currentCode) {
        this.endOffset = this.cursor;
        this.emitLexemes();
        this.currentCode = '';
        this.type = null;
      }
      return true;
    }
  }

  delimitString() {
    if (this.peek() === '"' || this.peek() === "'") {
      this.type = 'STRING';
      if (!this.inString) this.stringLatch = this.peek();
      // move into delimitString function
      if (!this.inString) {
        if (this.currentCode) {
          this.endOffset = this.cursor;
          this.emitLexemes();
          this.currentCode = '';
          this.type = null;
        }

        this.startOffset = this.cursor;
        this.currentCode = this.currentCode + this.consume();
        this.inString = true;
        return true;
      } //

      if (this.stringLatch !== this.peek()) {
        // If the current ' or " is  not the same the qutoation that started it, continue
        if (this.inString) {
          this.currentCode += this.consume();
          return true;
        }
      } //

      // Now the quotation matches the starting quotation
      this.currentCode += this.consume();
      this.endOffset = this.cursor; //basic version to define string before token is assigned
      this.emitLexemes(); // is this really the right time to push the currentCode
      this.currentCode = '';
      this.type = null;
      this.inString = false;
      this.stringLatch = '';
      return true;
    }

    if (this.inString) {
      this.currentCode += this.consume();
      return true;
    }
  }

  delimit() {
    if (!this.code)
      throw new Error({ type: 'INPUT_EMPTY', msg: 'No code found' });

    while (this.cursor < this.code.length) {
      if (this.delimitString()) continue;
      if (this.delimitWhitespace()) continue;
      if (this.delimitSyntax()) continue;
      if (this.delimitOperator()) continue;

      if (this.currentCode === '') {
        this.startOffset = this.cursor;
      }
      this.currentCode += this.consume();
    }

    if (!this.currentCode) this.startOffset = this.cursor;

    if (this.currentCode) {
      this.endOffset = this.cursor;
      this.emitLexemes();
      this.currentCode = '';
      this.type = null;
    }
    // Error if inString is still true here
    if (this.inString) throw new Error(`Unterminated string literal`);
  }
}

/// decimal . will break number literals
// no string escape handeling yet
// this.lexemes
// handle clousers - throw errors if from the wrong binding
