import { Play, Star } from "lucide-react";
import { getTranslations } from "next-intl/server";
import VideoCarousel from "./VideoCarousel";

type VideoEntry = {
  id: string;
  /** Where the video is hosted. Leave `videoId` empty to show a "coming soon" card. */
  source: "tiktok" | "facebook";
  /** TikTok video ID, or the ID at the end of a facebook.com/reel/{id} link. */
  videoId: string;
  name: string;
  procedure: string;
  rating: number;
  quote: string;
};

function embedUrl(video: VideoEntry) {
  if (video.source === "facebook") {
    const href = encodeURIComponent(`https://www.facebook.com/reel/${video.videoId}`);
    return `https://www.facebook.com/plugins/video.php?href=${href}&show_text=false`;
  }
  return `https://www.tiktok.com/embed/v2/${video.videoId}`;
}

function VideoCard({ video, comingSoon }: { video: VideoEntry; comingSoon: string }) {
  return (
    <div className="flex flex-col group">
      {/* Video area — portrait 9:16 matches TikTok / Reels format */}
      <div className="relative rounded-2xl overflow-hidden aspect-[9/16] bg-navy-dark border border-white/10 group-hover:border-gold/30 transition-colors duration-300">
        {video.videoId ? (
          <iframe
            src={embedUrl(video)}
            title={`${video.name} — ${video.procedure} patient testimonial`}
            allow="encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            loading="lazy"
            className="absolute inset-0 w-full h-full"
          />
        ) : (
          <>
            <div className="absolute inset-0 bg-gradient-to-br from-navy via-navy-dark to-navy-dark/60" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy-dark/80 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5">
              <p className="text-white font-semibold text-sm">{video.name}</p>
              <p className="text-gold text-xs tracking-wider">{video.procedure}</p>
            </div>
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <div className="w-16 h-16 rounded-full border-2 border-white/20 flex items-center justify-center bg-white/8">
                <Play size={22} className="text-white/65 fill-white/30 ml-1" />
              </div>
              <span className="text-white/65 text-[11px] tracking-widest uppercase">{comingSoon}</span>
            </div>
          </>
        )}
      </div>

      {/* Info below video */}
      <div className="mt-4 px-1">
        <div className="flex gap-0.5 mb-2">
          {[...Array(video.rating)].map((_, i) => (
            <Star key={i} size={12} className="fill-gold text-gold" />
          ))}
        </div>
        <p className="text-white/65 text-sm italic leading-relaxed">
          &ldquo;{video.quote}&rdquo;
        </p>
      </div>
    </div>
  );
}

export default async function CTABanner() {
  const t = await getTranslations("cta");

  const videos: VideoEntry[] = [
    {
      id: "v4",
      source: "facebook",
      videoId: "2708223082924436",
      name: t("video4Name"),
      procedure: t("video4Procedure"),
      rating: 5,
      quote: t("video4Quote"),
    },
    {
      id: "v1",
      source: "tiktok",
      videoId: "7642393826211925279",
      name: t("video1Name"),
      procedure: t("video1Procedure"),
      rating: 5,
      quote: t("video1Quote"),
    },
    {
      id: "v2",
      source: "tiktok",
      videoId: "7356006842247712046",
      name: t("video2Name"),
      procedure: t("video2Procedure"),
      rating: 5,
      quote: t("video2Quote"),
    },
    {
      id: "v3",
      source: "tiktok",
      videoId: "7403557762489257246",
      name: t("video3Name"),
      procedure: t("video3Procedure"),
      rating: 5,
      quote: t("video3Quote"),
    },
  ];

  return (
    <section className="py-24 bg-navy-dark relative overflow-hidden" id="patient-stories">
      <div className="absolute inset-0 hero-pattern opacity-20" />
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gold/40 to-transparent" />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="gold-divider mx-auto mb-5" />
          <h2 className="font-heading text-5xl md:text-6xl text-white font-light mb-4">
            {t("sectionTitle")}
          </h2>
          <p className="text-white/65 text-lg max-w-xl mx-auto">
            {t("sectionSubtitle")}
          </p>
        </div>

        {/* Swipeable row — portrait ratio for phone-recorded testimonials */}
        <VideoCarousel prevLabel={t("prevVideo")} nextLabel={t("nextVideo")}>
          {videos.map((v) => (
            <VideoCard key={v.id} video={v} comingSoon={t("comingSoon")} />
          ))}
        </VideoCarousel>
      </div>
    </section>
  );
}
