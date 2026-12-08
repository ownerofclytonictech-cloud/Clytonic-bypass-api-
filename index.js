const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3000;

// Spoofing Headers to act like an iPhone (Bypasses most basic bot blocks)
const SPOOF_HEADERS = {
    'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.5',
    'Referer': 'https://www.google.com/'
};

app.post('/api/bypass', async (req, res) => {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'Target URL is required' });

    console.log(`\n[🔥] TARGET LOCKED: ${url}`);
    
    try {
        // 1. Fetch the target page
        const response = await axios.get(url, { headers: SPOOF_HEADERS, timeout: 15000 });
        const html = response.data;
        const $ = cheerio.load(html);
        
        let extractedLinks = [];
        let apiEndpoints = [];

        // 2. Hunt for direct media links in HTML tags
        $('video, source, a').each((i, el) => {
            const src = $(el).attr('src') || $(el).attr('href');
            if (src && (src.includes('.mp4') || src.includes('.m3u8') || src.includes('.zip') || src.includes('.pdf'))) {
                extractedLinks.push(src);
            }
        });

        // 3. Hunt for hidden APIs in inline scripts (JavaScript)
        $('script').each((i, el) => {
            const scriptContent = $(el).html();
            if (scriptContent) {
                // Regex to find URLs inside strings
                const regex = /(https?:\/\/[^\s"'`]+\.(?:mp4|m3u8|json|api|zip|pdf)[^\s"'`]*)/g;
                const matches = scriptContent.match(regex);
                if (matches) {
                    extractedLinks.push(...matches);
                }
                
                // Regex to find API endpoints like /api/v1/download/123
                const apiRegex = /["'](\/api\/[a-zA-Z0-9_\-\/]+)["']/g;
                let match;
                while ((match = apiRegex.exec(scriptContent)) !== null) {
                    apiEndpoints.push(match[1]);
                }
            }
        });

        // 4. Clean up duplicates
        extractedLinks = [...new Set(extractedLinks)];
        apiEndpoints = [...new Set(apiEndpoints)];

        console.log(`[✅] Found ${extractedLinks.length} media links and ${apiEndpoints.length} API endpoints.`);

        res.json({
            status: 'success',
            target: url,
            media_links: extractedLinks,
            hidden_apis: apiEndpoints,
            powered_by: 'Clytonic Tech DM 😈⚡'
        });

    } catch (error) {
        console.error(`[❌] Bypass Failed:`, error.message);
        res.status(500).json({ 
            error: 'Target blocked the request or is offline.', 
            details: error.message 
        });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Clytonic Bypass API running on http://localhost:${PORT}`);
});
