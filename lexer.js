export default class lexer {
  constructor(code) {
    this.code = code;
    this.cursor = 0;
    this.delimitChar = {
      whitespace: [' ', '\n', '\t'], // Characters we truly want to throw away
      syntax: ['(', ')', '{', '}', '[', ']', ';', ',', '.'], // Characters we want to keep
      operator: ['+', '-', '*', '/', '=', '!', '<', '>', '&', '|', '^', '%'],
    };
    this.lexemes = [];
    this.currentCode = '';
    this.inString = false;
  }

  updateCode(code) {
    if (!code) throw new Error('No code found');
    this.code = code;
    this.cursor = 0;
    this.lexemes = [];
    this.currentCode = '';
    this.inString = false;
  }

  peek() {
    return this.code[this.cursor];
  }

  consume() {
    return this.code[this.cursor++];
  }

  // check if whitespace
  delimitWhitespace() {
    if (this.delimitChar.whitespace.includes(this.peek())) {
      if (this.currentCode) this.lexemes.push(this.currentCode);
      this.currentCode = '';
      this.consume();
      return true;
    }
  }

  // check if operator
  delimitOperator() {
    if (this.delimitChar.operator.includes(this.peek())) {
      if (this.currentCode) this.lexemes.push(this.currentCode);
      this.currentCode = '';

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

      if (this.delimitChar.operator.includes(second)) {
        const secondMatch = this.peek() + second;
        if (this.delimitChar.operator.includes(third)) {
          const thirdMatch = secondMatch + third;
          if (validThird.includes(thirdMatch)) {
            this.lexemes.push(thirdMatch);
            this.consume();
            this.consume();
            this.consume();
            return true;
          }
        }
        if (validSecond.includes(secondMatch)) {
          this.lexemes.push(secondMatch);
          this.consume();
          this.consume();
          return true;
        }
      }

      this.lexemes.push(this.consume());

      return true;
    }
  }

  //check if a syntax
  delimitSyntax() {
    if (this.delimitChar.syntax.includes(this.peek())) {
      if (this.currentCode) this.lexemes.push(this.currentCode);
      this.currentCode = '';
      this.lexemes.push(this.consume());
      return true;
    }
  }

  delimitString() {
    if (this.peek() === '"' || this.peek() === "'") {
      // move into delimitString function
      if (!this.inString) {
        if (this.currentCode) this.lexemes.push(this.currentCode);
        this.currentCode = this.consume(); // replace the current code
        this.inString = true;
        return true;
      }
      this.currentCode += this.consume(); //basic version to define string before token is assigned
      this.lexemes.push(this.currentCode);
      this.currentCode = '';
      this.inString = false;
      return true;
    }

    if (this.inString) {
      this.currentCode += this.consume();
      return true;
    }
  }

  delimit() {
    if (!this.code) throw new Error('No code found');

    while (this.cursor < this.code.length) {
      if (this.delimitString()) continue;
      if (this.delimitWhitespace()) continue;
      if (this.delimitSyntax()) continue;
      if (this.delimitOperator()) continue;

      this.currentCode += this.consume();
    }

    if (this.currentCode) this.lexemes.push(this.currentCode);
    // Error if inString is still true here
    const msg = '`';
    if (this.inString) throw new Error(`Unterminated string literal`);
  }
}

/// decimal . will break number literals
// no string escape handeling yet
// this.lexemes
// handle clousers - throw errors if from the wrong binding
