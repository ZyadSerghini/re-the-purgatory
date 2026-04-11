//import { useState } from 'react'
import './App.css'
import Picture from './Picture.tsx'
import Input from './Input.tsx'
import Question from './Question.tsx'
import { useState } from 'react'

function App() {
  const [layout, setLayout] = useState({
    layoutChoice: 0,
    orders: [0, 1, 2],
  })

  function randomizeLayout() {
    const newLayoutChoice = Math.floor(Math.random() * 3)

    const newOrders = [0, 1, 2].sort(() => Math.random() - 0.5)

    setLayout({
      layoutChoice: newLayoutChoice,
      orders: newOrders,
    })
  }

  return (
    <>
      <div id="main">
        <Picture src="ph" layout_choice={layout.layoutChoice} order={layout.orders[0]} />
        <Input
          layout_choice={layout.layoutChoice}
          order={layout.orders[1]}
          onCorrect={randomizeLayout}
        />
        <Question
          question="Lorem Ipsum"
          layout_choice={layout.layoutChoice}
          order={layout.orders[2]}
        />
      </div>
    </>
  )
}

export default App
