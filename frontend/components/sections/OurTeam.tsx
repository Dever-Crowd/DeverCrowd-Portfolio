"use client";
import H1 from "@/components/ui/H1";
import P from "@/components/ui/P";
import { usePublicTeam } from "@/hooks/useAdmins";
import TiltedCard from '../shared/TiltedCard';
import { useTranslations } from "next-intl";

const OurStack = () => {
    const { data: admins = [] } = usePublicTeam();
    const t = useTranslations("OurTeam");

    return (
        <section
            id="our-team"
            className="relative min-h-screen flex w-full flex-col items-center justify-center py-16 px-4 sm:px-16  gap-6 overflow-hidden"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[70%] h-96 z-0"
                style={{
                    background: "radial-gradient(ellipse 60% 60% at 50% 0%, rgba(255,255,255,0.05), transparent 70%)",
                }}
            />
            <H1>{t("title")}</H1>
            <P variant="muted" className="max-w-2xl text-center mb-2">
                {t("description")}
            </P>
            <div className="flex flex-wrap relative items-center justify-center w-full gap-5">
                {admins.map((admin) => {
                    return (
                        <TiltedCard
                            key={admin._id}
                            imageSrc={admin.pic}
                            altText={admin.nickname}
                            captionText={admin.nickname}
                            containerHeight="300px"
                            containerWidth="300px"
                            imageHeight="300px"
                            imageWidth="300px"
                            rotateAmplitude={12}
                            scaleOnHover={1.05}
                            showMobileWarning={false}
                            showTooltip
                            displayOverlayContent
                            overlayContent={
                                <div className="w-full rounded-b-[15px] border-t border-white/10 bg-black/75 px-4 py-3">
                                    {/* Name + Role */}
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex flex-col gap-0.5">
                                            <span className="text-sm font-semibold text-white leading-none">
                                                {admin.nickname}
                                            </span>
                                        </div>
                                        <span className="shrink-0 rounded-full bg-accent px-2.5 py-1 text-[10px] font-semibold text-accent-foreground uppercase tracking-wide">
                                            {admin.role}
                                        </span>
                                    </div>
                                </div>
                            }
                        />
                    )
                })}
            </div>
        </section>
    );
};

export default OurStack;