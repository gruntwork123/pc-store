import type { Product } from "@/lib/products";

export type BuildSlot =
  | "CPU"
  | "Motherboard"
  | "Memory"
  | "GPU"
  | "Case"
  | "PSU";

export type BuildSelection = Partial<Record<BuildSlot, Product>>;

export interface CompatibilityResult {
  isCompatible: boolean;
  errors: string[];
  warnings: string[];
  estimatedWattage: number;
  recommendedPsuWattage: number;
}

export function validateBuild(build: BuildSelection): CompatibilityResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const cpu = build.CPU;
  const motherboard = build.Motherboard;
  const memory = build.Memory;
  const gpu = build.GPU;
  const pcCase = build.Case;
  const psu = build.PSU;

  if (
    cpu?.specs.socket &&
    motherboard?.specs.socket &&
    cpu.specs.socket !== motherboard.specs.socket
  ) {
    errors.push(
      `CPU socket ${cpu.specs.socket} does not match motherboard socket ${motherboard.specs.socket}.`,
    );
  }

  if (
    memory?.specs.memoryType &&
    motherboard?.specs.memoryType &&
    memory.specs.memoryType !== motherboard.specs.memoryType
  ) {
    errors.push(
      `${memory.specs.memoryType} memory is not supported by this motherboard.`,
    );
  }

  if (
    memory?.specs.moduleCount &&
    motherboard?.specs.memorySlots &&
    memory.specs.moduleCount > motherboard.specs.memorySlots
  ) {
    errors.push(
      `Memory kit has ${memory.specs.moduleCount} modules, but the motherboard has only ${motherboard.specs.memorySlots} slots.`,
    );
  }

  if (
    motherboard?.specs.formFactor &&
    pcCase?.specs.supportedFormFactors &&
    !pcCase.specs.supportedFormFactors.includes(
      motherboard.specs.formFactor,
    )
  ) {
    errors.push(
      `${motherboard.specs.formFactor} motherboard does not fit this case.`,
    );
  }

  if (
    gpu?.specs.lengthMm &&
    pcCase?.specs.maxGpuLengthMm &&
    gpu.specs.lengthMm > pcCase.specs.maxGpuLengthMm
  ) {
    errors.push(
      `GPU length (${gpu.specs.lengthMm}mm) exceeds the case limit (${pcCase.specs.maxGpuLengthMm}mm).`,
    );
  }

  const componentTdp = [cpu, gpu].reduce(
    (total, product) => total + (product?.specs.tdpWatts ?? 0),
    0,
  );
  const estimatedWattage = componentTdp
    ? componentTdp + 100
    : 0;
  const recommendedPsuWattage = estimatedWattage
    ? Math.ceil(estimatedWattage / 50) * 50
    : 0;

  if (
    psu?.specs.wattage &&
    recommendedPsuWattage &&
    psu.specs.wattage < recommendedPsuWattage
  ) {
    warnings.push(
      `A ${psu.specs.wattage}W PSU is below the recommended ${recommendedPsuWattage}W.`,
    );
  }

  return {
    isCompatible: errors.length === 0,
    errors,
    warnings,
    estimatedWattage,
    recommendedPsuWattage,
  };
}
