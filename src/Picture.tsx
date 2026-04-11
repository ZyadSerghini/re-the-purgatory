import layouts from './layouts.ts'

type PicProps = {
  src: string
  layout_choice: number
  order: number
}

function Picture(props: PicProps) {
  const layout = layouts[props.layout_choice][props.order]
  return (
    <>
      <div
        id="img_div"
        style={{
          gridArea: `${layout[0]} / ${layout[1]} / span ${layout[2]} / span ${layout[3]}`,
        }}
      >
        <img src={'/public/img/' + props.src + '.jpg'} />
      </div>
    </>
  )
}

export default Picture
