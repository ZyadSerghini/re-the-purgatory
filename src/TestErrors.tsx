// src/TestErrors.tsx
// This file demonstrates errors caught by each ESLint plugin you have configured
/*
import { useState, useEffect } from 'react'

// ═══════════════════════════════════════════════════════════════════
// ❌ @eslint/js (base ESLint rules)
// ═══════════════════════════════════════════════════════════════════

// no-unused-vars: unused variable
const unusedVariable = 'I am never used'

// no-unused-vars: unused function parameter
function unusedParam(used: string, _notUsed: number) {
  console.log(used)
}

// ═══════════════════════════════════════════════════════════════════
// ❌ typescript-eslint
// ═══════════════════════════════════════════════════════════════════

// @typescript-eslint/no-explicit-any: avoid 'any' type
const badType: any = 'should use proper type'

// @typescript-eslint/no-unused-vars: unused variable (TS version)
const _tsUnused: string = 'also unused'

// ═══════════════════════════════════════════════════════════════════
// ❌ eslint-plugin-react-refresh
// ═══════════════════════════════════════════════════════════════════

// react-refresh/only-export-components: exporting a non-component function
// alongside a component breaks fast refresh (Vite config allows constants but not functions)
export const utilityFunction = () => {
  return 'this function export breaks HMR'
}

// ═══════════════════════════════════════════════════════════════════
// ❌ eslint-plugin-prettier
// ═══════════════════════════════════════════════════════════════════

// prettier/prettier: wrong quotes (your .prettierrc uses singleQuote: true)
const wrongQuotes = 'should use single quotes'

// prettier/prettier: trailing semicolon (your .prettierrc uses semi: false)
const extraSemi = 'no semicolon needed'

export default function TestErrors() {
  // ═══════════════════════════════════════════════════════════════════
  // ❌ eslint-plugin-react-hooks
  // ═══════════════════════════════════════════════════════════════════

  const [count, setCount] = useState(0)

  // react-hooks/rules-of-hooks: hooks called conditionally (BREAKS RULES)
  if (count > 0) {
    useEffect(() => {
      console.log('conditional effect')
    }, [])
  }

  // react-hooks/exhaustive-deps: missing dependency in useEffect
  useEffect(() => {
    console.log(count)
  }, []) // count is missing from deps

  return (
    <div>
      <h1>ESLint Test Errors</h1>

      <button onClick={() => setCount(count + 1)}>Count: {count}</button>

      <p>{badType}</p>
      <p>{wrongQuotes}</p>
      <p>{extraSemi}</p>
      <p>{utilityFunction()}</p>
    </div>
  )
}

// Note: The react-refresh error appears on utilityFunction above
// because you can't export non-component functions alongside components
*/
