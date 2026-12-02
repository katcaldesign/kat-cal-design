import LoopVideo from "../../components/LoopVideo";

/*
  Cover for the Steeds case: the Steeds logo animation, filling the card.

  The animation is 9:16 and the card is 4:5, so it is shorter than the clip.
  Rather than letterbox it, the clip runs the full width of the card and is
  centred top to bottom, and the frame trims an equal slice off each end. The
  logo sits in the middle of every shot, so the crop only ever loses the edges
  of the scenery around it.

  The file is the original export with its audio track taken out. It plays
  muted anyway, but a silent file is smaller and can never surprise anyone.

  Decorative: the card it sits in is already a button named by the case title,
  so the clip says nothing a screen reader needs to hear.
*/
export default function SteedsCover() {
  return (
    <div className="absolute inset-0 flex items-center overflow-hidden bg-ink">
      <div className="w-full transition-transform duration-500 group-hover:scale-[1.03]">
        <LoopVideo
          src="/work/steeds-cover.mp4"
          width={720}
          height={1280}
          poster="/work/steeds-cover-poster.jpg"
          label=""
          decorative
        />
      </div>
    </div>
  );
}
