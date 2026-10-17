"use client";
import { useMemo, useState } from "react";
import { money } from "../game-provider";
import {
  DISTRICTS,
  RIDE_SPEED,
  WALK_SPEED,
  cityPath,
  entrance,
  homePlace,
  planRide,
  type CityMap,
  type NeighborhoodId,
  type Place,
  type Point,
  type RideKind,
  type RidePlan,
} from "@/lib/isometric-world";
import { fuelUsed, type Vehicle } from "@/lib/garage";
import { activitiesAt } from "@/lib/city-activities";

export type Trip = {
  key: string;
  label: string;
  sub: string;
  target: Point;
  place: Place | null;
};

const SPEED = RIDE_SPEED;
// Rough door-to-door time in seconds, for comparing options.
const seconds = (tiles: number, speed: number) => Math.max(1, Math.round(tiles / speed));
const tripTime = (p: RidePlan, walkingMultiplier: number, car?: Vehicle) =>
  seconds(p.walk.length + p.finish.length, WALK_SPEED * walkingMultiplier) +
  seconds(p.route.length, p.kind === 'car' && car ? car.speed : SPEED[p.kind]) +
  (p.kind === "car" ? 0 : 3);

export function TravelMenu({
  city,
  origin,
  homeHood,
  here,
  ownsCar,
  activeCar,
  fuel,
  condition,
  balance,
  busy,
  walkingMultiplier = 1,
  onWalk,
  onRide,
}: {
  city: CityMap;
  /** Where the trip starts (the door when leaving a building). */
  origin: Point;
  homeHood: NeighborhoodId;
  here: NeighborhoodId;
  ownsCar: boolean;
  activeCar?: Vehicle;
  fuel: number;
  condition: number;
  balance: number;
  busy: boolean;
  walkingMultiplier?: number;
  onWalk: (trip: Trip) => void;
  onRide: (plan: RidePlan, trip: Trip) => void;
}) {
  const [trip, setTrip] = useState<Trip | null>(null);
  const groups = useMemo(
    () =>
      // The player's own district first.
      [...DISTRICTS]
        .sort((a, b) => (a.id === here ? -1 : b.id === here ? 1 : 0))
        .map((d) => ({
          district: d,
          trips: [
            ...(d.id === homeHood ? [homePlace(homeHood)] : []),
            ...d.places,
          ]
            .map<Trip>((p) => ({
              key: p.id,
              label: p.kind === "home" ? "🏠 Chez toi" : p.name,
              sub: p.seller ? `${p.seller} · ${p.role}` : p.role,
              target: entrance(p),
              place: p,
            }))
            .concat({
              key: `stop:${d.id}`,
              label: `🚐 Arrêt car rapide · ${d.name}`,
              sub: "Le carrefour principal du quartier",
              target: d.spawn,
              place: null,
            }),
        })),
    [here, homeHood],
  );
  const options = useMemo(() => {
    if (!trip) return null;
    const walk = cityPath(city, origin, trip.target);
    return {
      walk,
      taxi: planRide(city, origin, "taxi", trip.target),
      rapide: planRide(city, origin, "car-rapide", trip.target),
      car: ownsCar ? planRide(city, origin, "car", trip.target) : null,
    };
    // `origin` is captured when the destination is picked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip, city, ownsCar]);
  const option =
    "mb-2 flex w-full items-center justify-between gap-3 rounded-xl bg-white/8 p-3 text-left transition hover:bg-white/15 disabled:opacity-45";

  if (trip && options) {
    const { walk, taxi, rapide, car } = options;
    const there = !walk.length && !taxi;
    return (
      <>
        <button
          onClick={() => setTrip(null)}
          className="text-xs tracking-widest text-[#dac88e]"
        >
          ← DESTINATIONS
        </button>
        <h2 className="mb-1 mt-2 pr-8 text-2xl font-bold">{trip.label}</h2>
        <p className="mb-4 text-sm text-white/60">{trip.sub}</p>
        {there ? (
          <p className="rounded-xl bg-white/5 p-3 text-sm">Tu y es déjà.</p>
        ) : (
          <>
            <button disabled={busy || !walk.length} onClick={() => onWalk(trip)} className={option}>
              <span>
                <b className="block">🚶 À pied</b>
                <small className="text-white/60">Tu marches à travers la ville</small>
              </span>
              <span className="text-right text-sm">
                Gratuit
                <small className="block text-white/60">~{seconds(walk.length, WALK_SPEED * walkingMultiplier)} s</small>
              </span>
            </button>
            <button
              disabled={busy || !taxi || balance < (taxi?.fare ?? 0)}
              onClick={() => taxi && onRide(taxi, trip)}
              className={option}
            >
              <span>
                <b className="block">🚕 Taxi</b>
                <small className="text-white/60">Il vient te chercher au bord de la route</small>
              </span>
              <span className="text-right text-sm">
                {taxi ? money(taxi.fare) : "Indisponible"}
                {taxi && <small className="block text-white/60">~{tripTime(taxi, walkingMultiplier)} s</small>}
              </span>
            </button>
            <button
              disabled={busy || !rapide || balance < (rapide?.fare ?? 0)}
              onClick={() => rapide && onRide(rapide, trip)}
              className={option}
            >
              <span>
                <b className="block">🚐 Car rapide</b>
                <small className="text-white/60">
                  {rapide
                    ? "Rejoins l'arrêt, descends à l'arrêt le plus proche"
                    : "Pas de ligne utile pour ce trajet"}
                </small>
              </span>
              <span className="text-right text-sm">
                {rapide ? money(rapide.fare) : "—"}
                {rapide && <small className="block text-white/60">~{tripTime(rapide, walkingMultiplier)} s</small>}
              </span>
            </button>
            {ownsCar && activeCar ? (
              <button
                disabled={busy || !car || fuel < fuelUsed(car?.route.length ?? 0, activeCar) || condition <= 0}
                onClick={() => car && onRide(car, trip)}
                className={option}
              >
                <span>
                  <b className="block">🚗 Ma voiture</b>
                  <small className="text-white/60">{activeCar.name} · carburant {fuel}% · état {condition}%</small>
                </span>
                <span className="text-right text-sm">
                  Gratuit
                  {car && <small className="block text-white/60">~{tripTime(car, walkingMultiplier, activeCar)} s · {fuelUsed(car.route.length, activeCar)} % carburant</small>}
                </span>
              </button>
            ) : (
              <p className="rounded-xl bg-white/5 p-3 text-xs text-white/60">
                Passe au Garage Mamadou, à Plateau, pour choisir ta première voiture.
              </p>
            )}
          </>
        )}
      </>
    );
  }

  return (
    <>
      <p className="text-xs tracking-widest text-[#dac88e]">SE DÉPLACER</p>
      <h2 className="mb-4 mt-2 text-2xl font-bold">On va où ?</h2>
      <svg viewBox="0 0 108 72" className="mb-4 w-full rounded-xl bg-[#2bbdcc]" role="img" aria-label="Plan de Dakar : six quartiers, leurs rues et commerces">
        {DISTRICTS.map(d=><g key={d.id}>
          <rect x={d.bounds.x} y={Math.max(4,d.bounds.y)} width={Math.min(d.bounds.w,104-d.bounds.x)} height={d.bounds.d-(d.bounds.y===0?4:0)} fill={d.ground[0]}/>
          {d.zones.map((z,i)=><rect key={'z'+i} x={z.x} y={z.y} width={z.w} height={z.d} fill={z.colors[0]}/>)}
          {d.roads.map((r,i)=><rect key={'r'+i} x={r.x} y={Math.max(4,r.y)} width={Math.min(r.w,104-r.x)} height={r.d-(r.y===0?4:0)} fill={d.road}/>)}
          {d.places.map(p=><g key={p.id}><rect x={p.x+.4} y={p.y+.5} width={p.w} height={p.d} fill="#25476a" opacity=".2"/><rect x={p.x} y={p.y} width={p.w} height={p.d} rx=".4" fill={p.color}/></g>)}
          <text x={d.bounds.x+18} y={d.bounds.y+34} textAnchor="middle" fontSize="2.5" fontWeight="bold" fill="#29475b">{d.name}</text>
        </g>)}
        <path d="M35 4V72M71 4V72M0 35H104" stroke="#53677c" strokeWidth="2"/>
        <circle cx={origin.x} cy={origin.y} r="1.7" fill="#fff" stroke="#153e59" strokeWidth=".7"/>
      </svg>
      <p className="mb-4 text-xs text-white/70">Explore les quartiers pour gagner des VCFA, de l’XP et du statut. Les missions prestigieuses se débloquent à 100 et 300 de statut.</p>
      {groups.map(({ district, trips }) => (
        <section key={district.id} className="mb-4">
          <p
            className="mb-2 border-l-4 pl-2 text-xs font-bold tracking-widest text-white/80"
            style={{ borderColor: district.color }}
          >
            {district.name.toUpperCase()}
            {district.id === here && <span className="ml-2 text-[#dac88e]">· TU ES ICI</span>}
          </p>
          {trips.map((t) => (
            <button
              key={t.key}
              disabled={busy}
              onClick={() => setTrip(t)}
              className="mb-2 block w-full rounded-xl bg-white/8 p-3 text-left transition hover:bg-white/15"
            >
              <b>{t.label}</b>
              <small className="block text-white/60">{t.sub}</small>
              {activitiesAt(t.key).map(a=><small key={a.id} className="mt-1 block text-[#82eac7]">{a.title} · +{a.status} statut{a.requiredStatus?` · requis : ${a.requiredStatus}`:''}</small>)}
            </button>
          ))}
        </section>
      ))}
    </>
  );
}
