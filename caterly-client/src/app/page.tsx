import Hero from "@/components/home/hero";
import FeaturedPackages from "@/components/home/featured-packages";
import Categories from "@/components/home/categories";
import HowItWorks from "@/components/home/how-it-works";
import WhyChooseCaterly from "@/components/home/why-choose";
import Testimonials from "@/components/home/testimonials";
import PartnerCta from "@/components/home/partner-cta";

export default function Home() {
  return (
    <>
      <Hero />
      <FeaturedPackages />
      <Categories />
      <HowItWorks />
      <WhyChooseCaterly />
      <Testimonials />
      <PartnerCta />
    </>
  );
}
