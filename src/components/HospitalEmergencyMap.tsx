import React from 'react';
import { HospitalMapplMap } from './HospitalMapplMap';

interface HospitalEmergencyMapProps {
  onReserveSuccess?: () => void;
}

export const HospitalEmergencyMap: React.FC<HospitalEmergencyMapProps> = () => {
  return <HospitalMapplMap />;
};
