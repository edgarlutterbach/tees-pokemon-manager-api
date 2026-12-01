/** @type {import('jest').Config} */
module.exports = {
  // 1. Compilação TypeScript sob demanda (transpilação isolada, sem type-check)
  testEnvironment: 'node',
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.test.json' }],
  },

  // Cache dentro do projeto: evita falhas de rename na pasta Temp do Windows
  cacheDirectory: '<rootDir>/node_modules/.cache/jest',

  // 2. Onde procurar os testes
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/*.spec.ts', '**/*.test.ts'],

  // Integração usa bcrypt e banco real: margem acima dos 5s padrão
  testTimeout: 15000,

  // 3. Limpeza automática de spies e mocks entre os testes
  clearMocks: true,

  // 4. Path aliases idênticos ao tsconfig.json
  moduleNameMapper: {
    '^@domain/(.*)$': '<rootDir>/src/domain/$1',
    '^@application/(.*)$': '<rootDir>/src/application/$1',
    '^@infrastructure/(.*)$': '<rootDir>/src/infrastructure/$1',
    '^@main/(.*)$': '<rootDir>/src/main/$1',
    '^@tests/(.*)$': '<rootDir>/tests/$1',
  },

  // 5. Cobertura apenas das regras de negócio (Domínio + Aplicação)
  collectCoverageFrom: [
    'src/domain/**/*.ts',
    'src/application/**/*.ts',
    '!src/**/*.d.ts',
    '!src/**/index.ts',
    '!src/domain/repositories/**',
    '!src/domain/gateways/**',
    '!src/domain/providers/**',
    '!src/application/dtos/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text-summary', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80,
    },
  },
};