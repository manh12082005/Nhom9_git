const { GeminiFreeProvider } = require("./providers/geminiFreeProvider");

// Provider selection stays behind this adapter. Production currently ships
// only the unbilled Gemini Free Tier implementation; do not add paid fallback.
let provider;

const getLlmProvider = () => {
    if (!provider) provider = new GeminiFreeProvider();
    return provider;
};

const setLlmProviderForTests = (testProvider) => {
    provider = testProvider;
};

module.exports = { getLlmProvider, setLlmProviderForTests };
