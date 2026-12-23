import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  sample(): Promise<{
    pssBytes: number;
    rssBytes: number | null;
    availableBytes: number;
    totalBytes: number;
  }>;
}

export default TurboModuleRegistry.get<Spec>('G05Memory');
