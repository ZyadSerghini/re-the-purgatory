import layouts from './layouts.ts'

type InputProps = {
  layout_choice: number
  order: number
}

function Input(props: InputProps) {
  const layout = layouts[props.layout_choice][props.order]
  return (
    <>
      <div
        id="input_div"
        style={{
          gridArea: `${layout[0]} / ${layout[1]} / span ${layout[2]} / span ${layout[3]}`,
        }}
      >
        <input placeholder="Type your answer..." />
        <button>Submit</button>
      </div>
    </>
  )
}

export default Input
