
import Link from "next/link";

export default function InnovationMelaSection() {
  return (
    <section className="relative overflow-hidden bg-[#080808] px-6 py-20 text-center text-white">
      <div className="mx-auto max-w-4xl">
        <p className="mb-4 text-sm uppercase tracking-[0.3em] text-orange-400">
          E-Cell MIT Manipal Presents
        </p>

        <h2 className="mb-5 text-4xl font-bold md:text-6xl">
          Innovation Mela 2027
        </h2>

        <p className="mx-auto mb-8 max-w-2xl text-base text-white/65 md:text-lg">
          Have an idea, startup, project, or innovation to showcase?
          Bring your venture to the forefront.
        </p>

        <Link
          href="/innovation-mela"
          className="inline-flex items-center justify-center rounded-full bg-orange-500 px-8 py-4 font-semibold text-black transition hover:bg-orange-400"
        >
          Register Now →
        </Link>
      </div>
    </section>
  );
}
