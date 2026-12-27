import { exitOnInvalidSettings } from '@repo/config'
import { getEnv } from './env'

exitOnInvalidSettings(getEnv)
