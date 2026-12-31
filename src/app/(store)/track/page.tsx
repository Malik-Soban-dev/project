import type { Metadata } from "next";
import { Gable } from "@/components/brand/Gable";
import { TrackForm } from "@/components/checkout/OrderBits";

export const metadata: Metadata = { title: "Track an order" };

export default function TrackPage() {
  return (
    <section className="mx-auto grid max-w-[80rem] items-end gap-x-20 gap-y-10 px-5 pb-24 pt-20 sm:px-8 lg:grid-cols-2 lg:pb-32 lg:pt-28">
      <div>
        <Gable lines={["Where", "is it"]} width={520} wall={150} roof={140} className="w-full max-w-[24rem] text-lac" />
        <h1 className="wide mt-8 text-[clamp(1.7rem,3vw,2.5rem)]">Track an order</h1>
        <p className="mt-3 max-w-[44ch] text-lg">Your order number starts with an A. It&apos;s on the page you saw after paying.</p>
      </div>
      <TrackForm />
    </section>
  );
}
