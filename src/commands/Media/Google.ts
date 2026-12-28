import MessageHandler from '../../Handlers/MessageHandler.js'
import BaseCommand from '../../lib/BaseCommand.js'
import WAClient from '../../lib/WAClient.js'
import { IParsedArgs, ISimplifiedMessage } from '../../typings/index.js'
import axios from 'axios'

export default class Command extends BaseCommand {
    constructor(client: WAClient, handler: MessageHandler) {
        super(client, handler, {
            command: 'google',
            aliases: ['g', 'search'],
            description: 'Search on the web ',
            category: 'media',
            usage: `${client.config.prefix}google [query]`,
            baseXp: 10
        })
    }
    run = async (M: ISimplifiedMessage, { joined }: IParsedArgs): Promise<void> => {
        if (!this.client.config.gkey) return void M.reply('No google API key set')
        if (!joined) return void M.reply('🔎 Provide a search term')
        const term = joined.trim()
        const rawBaseUrl = (process.env.GOOGLE_CSE_BASE_URL || 'https://www.googleapis.com/customsearch/v1').trim()
        let endpointUrl: URL
        try {
            endpointUrl = new URL(rawBaseUrl || 'https://www.googleapis.com/customsearch/v1')
        } catch {
            return void M.reply('🔍 Invalid GOOGLE_CSE_BASE_URL: HTTPS endpoint required')
        }
        if (endpointUrl.protocol !== 'https:') {
            return void M.reply('🔍 Invalid GOOGLE_CSE_BASE_URL: HTTPS endpoint required')
        }
        const cx = (process.env.GOOGLE_CSE_CX || 'baf9bdb0c631236e5').trim()
        endpointUrl.searchParams.set('q', term)
        endpointUrl.searchParams.set('key', this.client.config.gkey)
        endpointUrl.searchParams.set('cx', cx)
        await axios
            .get(endpointUrl.toString(), {
                beforeRedirect: (options: { protocol?: string }) => {
                    if (options.protocol && options.protocol !== 'https:') {
                        throw new Error('Refusing insecure HTTP redirect for API key request')
                    }
                }
            })
            .then((res) => {
                if (res.status !== 200) return void M.reply(`🔍 Error: ${res.status}`)
                const items = Array.isArray(res.data?.items) ? res.data.items : []
                if (!items.length) return void M.reply(`🔍 No results found for *${term}*`)
                let result = ``
                let index = 1
                for (const item of items) {
                    result += `*👾${index}.Title* : ${item.title}\n*🔗Link* : ${item.link}\n*📖Snippet* : ${item.snippet}\n\n`
                    index++
                }
                // return void M.reply(`🔍Command Used : ${Command.count} times\n Result for *${term}*\n\n\n ${result}`)
                return void M.reply(`🔍 Result for *${term}*\n\n\n ${result}`)
            })
            .catch((err) => {
                M.reply(`🔍 Error: ${err}`)
            })
    }
}
