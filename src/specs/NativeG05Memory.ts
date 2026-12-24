import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  internetAvailable(): Promise<boolean>;
  sample(): Promise<{
    source: string;
    sampleMs: number;
    pssBytes: number;
    rssBytes: number | null;
    swapPssBytes: number | null;
    availableBytes: number;
    totalBytes: number;
  }>;
}

export default TurboModuleRegistry.get<Spec>('G05Memory');
