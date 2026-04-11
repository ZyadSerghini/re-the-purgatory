import layouts from './layouts.ts'

type QuestionProps = {
  question: string
  layout_choice: number
  order: number
}

function Question(props: QuestionProps) {
  const layout = layouts[props.layout_choice][props.order]
  return (
    <>
      <div
        id="question_div"
        style={{
          gridArea: `${layout[0]} / ${layout[1]} / span ${layout[2]} / span ${layout[3]}`,
        }}
      >
        <p>{props.question}</p>
      </div>
    </>
  )
}

export default Question
