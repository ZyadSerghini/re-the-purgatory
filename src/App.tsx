//import { useState } from 'react'
import './App.css'
import Picture from './Picture.tsx'
import Input from './Input.tsx'
import Question from './Question.tsx'

function App() {
  return (
    <>
      <div id="main">
        <Picture src="ph" layout_choice={0} order={0} />
        <Input layout_choice={0} order={1} />
        <Question question="Lorem Ipsum" layout_choice={0} order={2} />
      </div>
    </>
  )
}

export default App
