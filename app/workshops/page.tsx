
import { fetchAllWorkshops } from "@/utils/actions";
import BookNowButton from "@/components/booking/BookNowButton";
import { formatCurrency } from "@/utils/format";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function getWorkshopImage(image: string) {
  try {
    const parsed = JSON.parse(image);

    if (Array.isArray(parsed) && typeof parsed[0] === "string") {
      return parsed[0];
    }
  } catch {
    // image is a normal URL
  }

  return image || "/images/workshop.jpg";
}

export default async function Workshops() {
  const workshops = await fetchAllWorkshops();

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-10">

      <div className="mb-10">
        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.25em] text-[#a77b4f]">
          Learn · Create · Craft
        </p>

        <h1 className="text-4xl font-bold text-[#33251d] md:text-5xl">
          Upcoming Workshops
        </h1>

        <p className="mt-4 text-lg text-gray-600">
          Join our workshops and discover the art of handmade
          leather craftsmanship.
        </p>
      </div>

      {workshops.length === 0 ? (
        <div className="rounded-xl border border-[#e8e1d7] bg-white p-10 text-center">
          <h2 className="text-2xl font-bold text-[#33251d]">
            No Upcoming Workshops
          </h2>

          <p className="mt-3 text-gray-600">
            Please check back later for new workshop dates.
          </p>
        </div>
      ) : (
        workshops.map((workshop) => (
          <div key={workshop.id}>
            {workshop.sessions.map((session) => {
              const remainingSeats = Math.max(
                session.capacity - session.bookedSeats,
                0
              );

              return (
                <article
                  key={session.id}
                  className="mb-8 rounded-xl border border-[#e8e1d7] bg-white p-6 shadow-sm transition hover:shadow-md md:p-8"
                >
                  <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-[1.8fr_1fr]">

                    <div>
                      <span className="inline-block rounded-full bg-[#e8f0e8] px-4 py-1 text-sm font-semibold text-[#47734e]">
                        Upcoming Event
                      </span>

                      <p className="mt-5 text-xl font-bold text-[#17445c]">
                        {new Date(session.scheduledDate).toLocaleString(
                          "en-CA",
                          {
                            dateStyle: "long",
                            timeStyle: "short",
                            timeZone: "America/Toronto",
                          }
                        )}
                      </p>

                      <h2 className="mt-3 text-3xl font-bold text-[#d95b0b]">
                        {workshop.workshopName}
                      </h2>

                      <p className="mt-5 text-lg text-gray-800">
                        <strong>Leather Workshop</strong>{" "}
                        Ottawa, Ontario, Canada
                      </p>

                      <p className="mt-5 text-lg leading-8 text-gray-700">
                        {workshop.description}
                      </p>

                      <p className="mt-5 text-base font-semibold text-[#9b7048]">
                        Price: {formatCurrency(workshop.price)}
                      </p>

                      <p className="mt-2 text-sm text-gray-500">
                        {remainingSeats} seats available
                      </p>

                    {remainingSeats > 0 ? (
                    <BookNowButton
                      workshopId={workshop.id}
                      workshopName={workshop.workshopName}
                      price={workshop.price}
                      image={getWorkshopImage(workshop.image)}
                      session={session}
                    />
                  ) : (
                    <button
                      disabled
                      className="mt-6 rounded-md bg-gray-300 px-7 py-3 font-semibold text-gray-600"
                    >
                      Fully Booked
                    </button>
                  )}
                    </div>

                    <div className="relative h-[280px] overflow-hidden rounded-lg md:h-[350px]">
                      <img
                        src={getWorkshopImage(workshop.image)}
                        alt={workshop.workshopName}
                        className="h-full w-full object-cover"
                      />
                    </div>

                  </div>
                </article>
              );
            })}
          </div>
        ))
      )}

    </div>
  );
}
