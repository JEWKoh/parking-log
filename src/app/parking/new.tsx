import { ParkingForm } from '@/screens/parking-form';

/** Opens an empty form. Route parameters are ignored on purpose. */
export default function NewParkingRoute() {
  return <ParkingForm parking={null} initialBuilding={null} />;
}
