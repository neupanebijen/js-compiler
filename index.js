import Lexer from './lexer.js';
import Parser from './parser.js';
import Evaluator from './evaluator.js';
import Lexer from './lexer.js';

console.log('Compiler Started');

const codeForm = document.getElementById('codeForm');

const handleCodeSubmit = (e) => {
  e.preventDefault();
  try {
    const code = document.getElementById('codeEntry').value;

    const lexer = new Lexer(code);
    const tokens = lexer.getTokens();

    const parser = new Parser(tokens);
    const ast = parser.parse();

    const evaluator = new Evaluator();
    return evaluator.evaluate(ast, parser.symbolTable);
  } catch (e) {
    console.error('Compilation failed', e.message);
  }
};

codeForm.addEventListener('submit', handleCodeSubmit);
