const { sequelize } = require('./models');

async function getCreateTables() {
  try {
    const [tables] = await sequelize.query('SHOW TABLES');
    let result = '';
    for (let i = 0; i < tables.length; i++) {
      const tableName = Object.values(tables[i])[0];
      const [create] = await sequelize.query(`SHOW CREATE TABLE \`${tableName}\``);
      result += create[0]['Create Table'] + ';\n\n';
    }
    const fs = require('fs');
    fs.writeFileSync('schema_erd.sql', result);
    console.log('Done');
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
}
getCreateTables();
