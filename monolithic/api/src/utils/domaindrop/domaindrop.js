import { DomainDrop } from '@domaindrop/node'
import { envs } from '../../lib/env.js'

export const drop = new DomainDrop({
    apiKey: envs.DOMAINDROP_API_KEY
});

