import { User } from '@prisma/client';

const ENERGY_REGEN_MINUTES = parseInt(process.env.ENERGY_REGEN_MINUTES || '5');
const MAX_ENERGY = parseInt(process.env.MAX_ENERGY || '100');

export function calculateCurrentEnergy(user: User): number {
  const now = new Date();
  const lastUpdate = user.energyUpdatedAt;
  const minutesPassed = Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60));
  
  const energyRegened = Math.floor(minutesPassed / ENERGY_REGEN_MINUTES);
  const currentEnergy = Math.min(user.energy + energyRegened, MAX_ENERGY);
  
  return currentEnergy;
}

export function calculateEnergyCost(weaponLevel: number, rangeLevel: number): number {
  return 1 + weaponLevel + rangeLevel;
}

export function calculateReward(weaponLevel: number, rangeLevel: number): bigint {
  return BigInt(300 + 250 * weaponLevel + 200 * rangeLevel);
}

export function getNextEnergyRegenTime(user: User): Date {
  const now = new Date();
  const lastUpdate = user.energyUpdatedAt;
  const minutesPassed = (now.getTime() - lastUpdate.getTime()) / (1000 * 60);
  const minutesToNext = ENERGY_REGEN_MINUTES - (minutesPassed % ENERGY_REGEN_MINUTES);
  
  return new Date(now.getTime() + minutesToNext * 60 * 1000);
}

export const UPGRADE_COSTS: { [level: number]: bigint } = {
  1: BigInt(50000),
  2: BigInt(120000),
  3: BigInt(300000),
  4: BigInt(800000),
  5: BigInt(2000000),
  6: BigInt(5000000),
  7: BigInt(12000000),
  8: BigInt(25000000),
  9: BigInt(50000000),
};

export const MAX_LEVEL = 10;
export const MAX_LEVEL_DIFF = 3;

export function canUpgrade(currentLevel: number, otherLevel: number): boolean {
  if (currentLevel >= MAX_LEVEL) return false;
  const newLevel = currentLevel + 1;
  return Math.abs(newLevel - otherLevel) <= MAX_LEVEL_DIFF;
}
