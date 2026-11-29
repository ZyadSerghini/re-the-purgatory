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
                <img src={'/img/' + props.src} />
            </div>
        </>
    )
}

export default Picture
