// Jest copies process.env for each test file, so a test cannot change the time zone of the
// running process. The time zone is set here, before the workers start, to UTC+8 (no daylight
// saving). Tests build their dates from local time, so they do not depend on the value.
module.exports = async () => {
  process.env.TZ = 'Asia/Singapore';
};
