const baseConfig = require("@trainerr/eslint-config/base.js");
module.exports = [...baseConfig, { ignores: ["infra/cdk.out/**"] }];
