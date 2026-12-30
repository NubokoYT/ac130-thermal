-- Pose samples belong to their tracking records and expire with them.
local Heat = {}
local cache = setmetatable({}, {__mode="k"})
local names = {"Head","Pelvis","L_UpperArm","L_Forearm","L_Hand","R_UpperArm","R_Forearm","R_Hand","L_Calf","L_Foot","R_Calf","R_Foot"}
local tags = {31086,11816,45509,61163,18905,40269,28252,57005,63931,14201,36864,52301}
function Heat.sample(m,at,t,num,vec)
    local c = cache[m]
    if not c then c={idx={},next=0} cache[m]=c end
    if t<c.next then return end
    c.next=t+0.046
    local p={}
    for i,name in names do
        local idx=c.idx[i]
        if not idx then
            if type(vise.joaat)=="function" then
                idx=num("ENTITY::GET_ENTITY_BONE_INDEX_BY_NAME","h,u32->i32",m.h,vise.joaat("SKEL_"..name))
            end
            if not idx or idx<=0 then idx=num("PED::GET_PED_BONE_INDEX","h,i32->i32",m.h,tags[i]) end
            if idx and idx>0 and idx<1024 then c.idx[i]=idx else c.idx[i]=-1 end
        end
        if c.idx[i]>0 then
            local v=vec("ENTITY::GET_WORLD_POSITION_OF_ENTITY_BONE","h,i32->v3",m.h,c.idx[i])
            if v then
                local x,y,z=v[1]-at[1],v[2]-at[2],v[3]-at[3]
                if x*x+y*y+z*z<4 then p[i]={x,y,z} end
            end
        end
    end
    if p[1] and p[2] then
        local d=0
        for i=1,3 do d+=(p[1][i]-p[2][i])^2 end
        if d>0.09 and d<1.6 then c.pose=p c.time=t return end
    end
    c.idx={} c.next=t+0.65
end
function Heat.offset(m,t,index)
    local c=cache[m]
    if c and c.pose and math.abs(t-c.time)<0.20 then return c.pose[index] end
    return nil
end
function Heat.project(m,t,base,cam,aspect,project)
    local c=cache[m]
    if not c or not c.pose or math.abs(t-c.time)>0.28 then return nil end
    local pts={}
    for i,v in c.pose do
        local x,y=project(cam,{base[1]+v[1],base[2]+v[2],base[3]+v[3]},aspect)
        if x then pts[i]={x,y} end
    end
    return pts
end
return Heat
