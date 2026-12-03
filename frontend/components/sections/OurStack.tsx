"use client";
import H1 from "@/components/ui/H1";
import P from "@/components/ui/P";
import DomeGallery from "../shared/DomeGallery";
import { useTranslations } from "next-intl";

const OurStack = () => {
    const t = useTranslations("OurStack");

    return (
        <section
            id="our-stack"
            className="relative min-h-screen flex w-full flex-col items-center justify-center py-16 px-4 sm:px-16 gap-6 overflow-hidden"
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
            <div id="logoloop" className="flex flex-col relative h-[50vh] items-center justify-center w-full md:w-[50%]">
                <DomeGallery
                    fit={0.5}
                    minRadius={200}
                    maxVerticalRotationDeg={20}
                    segments={12}
                    dragDampening={2}
                    overlayBlurColor="background"
                />
            </div>
        </section>
    );
};

export default OurStack;