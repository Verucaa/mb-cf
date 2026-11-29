const moviebox = require('../moviebox.js');

module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const { action, q, id, path, se, ep } = req.query;

    try {
        let data;
        if (action === 'trending') data = await moviebox.trending();
        else if (action === 'search') data = await moviebox.search(q);
        else if (action === 'detail') data = await moviebox.detailByPath(path);
        else if (action === 'play') {
            data = await moviebox.playFull(id, se, ep, path);
        } else {
            return res.status(400).json({ error: 'Invalid action' });
        }
        res.status(200).json(data);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
