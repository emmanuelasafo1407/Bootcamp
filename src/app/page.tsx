"use client";
import dynamic from 'next/dynamic';

const SensorViewDashboard = dynamic(
  () => import('@/components/sensorview-dashboard'),
  { ssr: false }
);

export default function Home() {
  return <SensorViewDashboard />;
}
