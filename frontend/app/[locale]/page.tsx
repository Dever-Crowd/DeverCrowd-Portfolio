"use client";

import dynamic from "next/dynamic";
import Hero from "@/components/sections/Hero";
import FloatingNav from "@/components/ui/FloatingNav";
import { useLenis } from "@/hooks/useLenis";

const About = dynamic(() => import("@/components/sections/About"));

const OurTeam = dynamic(() => import("@/components/sections/OurTeam"));
const Testomonials = dynamic(
  () => import("@/components/sections/Testomonials"),
);

const HomePage = () => {
  useLenis();
  return (
    <>
      <FloatingNav />
      <Hero />
      <About />
      <OurTeam />
      <Testomonials />
    </>
  );
};

export default HomePage;
