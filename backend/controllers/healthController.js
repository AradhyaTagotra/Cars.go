const pool = require("../config/db");

async function testDb(req,res){
    try{
        const result = await pool.query("SELECT NOW()");
        res.json(result.rows);
    }catch(err){
        res.status(500).json({error: err.message});
    }
}

module.exports = {testDb};