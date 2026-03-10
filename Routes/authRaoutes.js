const express=require("express")
const jwr=require("jsonwebtoken")
const bcrypt=require("bcryptjs")

const userLogin= await (req,res)=>{
const {email,password}=req.body
    
}
const userRegister= await (req,res)=>{
const {name,email,userName,password,role,}=req.body

}


module.exports={userLogin,userRegister}
