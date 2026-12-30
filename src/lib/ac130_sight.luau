-- Beta 3.1. Only the thermal pedestrian overlay uses this state.
local S={}
local owner, records, pending, tile, scanAt, cursor, stats
local hit,point,normal,entity=buffer.create(16),buffer.create(16),buffer.create(16),buffer.create(16)
local tiles={{0,0},{-1,1},{1,-1},{1,1},{-1,-1},{0,1},{0,-1},{1,0},{-1,0}}
local function inside(cam,p,aspect,project)
    local x,y=project(cam,p,aspect)
    return x and x>0 and x<1 and y>0 and y<1
end
function S.visible(m,t)
    local r=records and records[m.h]
    return r and r.m==m and r.clear and math.abs(t-r.checked)<0.48
end
function S.update(f,c,aspect,project,find,num,call,active,log)
    local t=c.t
    if owner~=f.track then
        owner=f.track records={} pending={} tile=0 scanAt=0 cursor=0
        stats={next=t+5,clear=0,blocked=0,failed=0}
    end
    for i=#pending,1,-1 do
        local q=pending[i]
        local ok,status=call("SHAPETEST::GET_SHAPE_TEST_RESULT","i32,buf,buf,buf,buf,b->u32",q.id,hit,point,normal,entity,false)
        if ok and status==1 and t-q.t<0.35 then continue end
        table.remove(pending,i)
        local r=q.r
        r.busy=false
        r.clear=false
        if ok and status==2 and t-q.t<0.35 then
            r.checked=q.t
            r.clear=buffer.readi32(hit,0)==0
            if r.clear then stats.clear+=1 else stats.blocked+=1 end
        else stats.failed+=1 end
    end
    if not active then records={} scanAt=0 return end
    local live={}
    for _,m in owner.marks do
        if m.person then
            live[m.h]=true
            if not records[m.h] then records[m.h]={m=m,last=t,checked=-10} end
        end
    end
    for h in records do if not live[h] then records[h]=nil end end
    if t>=scanAt then
        scanAt=t+0.10
        tile=tile%#tiles+1
        local v=tiles[tile]
        local slope=math.tan(math.rad(c.fov)*0.5)
        local pitch,yaw=math.rad(c.pitch),math.rad(c.yaw)
        local sp,cp,sy,cy=math.sin(pitch),math.cos(pitch),math.sin(yaw),math.cos(yaw)
        local u,b=v[1]*slope*aspect*0.67,v[2]*slope*0.67
        -- Aim.lens advances the eye along the sight line. The aim range starts at the aircraft.
        local dx,dy,dz=c.at[1]-f.at[1],c.at[2]-f.at[2],c.at[3]-f.at[3]
        local advance=math.sqrt(dx*dx+dy*dy+dz*dz)
        local remaining=math.max(1,f.aim.range-advance)
        local depth=remaining*math.clamp(sp/math.min(-0.08,sp+b*cp),0.55,2.4)
        local forward=cp-sp*b
        local pos={c.at[1]+depth*(-sy*forward+cy*u),c.at[2]+depth*(cy*forward+sy*u),c.at[3]+depth*(sp+b*cp)}
        local list={}
        find(f,1,pos,math.clamp(depth*slope*0.46*math.sqrt(aspect^2+1/math.max(0.08,sp*sp)),32,240),96,list)
        for _,item in list do
            local h=item.h
            if records[h] then records[h].last=t
            else
                local m={h=h,person=true,seen=0,at={0,0,0},v={0,0,0},t=-1}
                records[h]={m=m,last=t,checked=-10}
                table.insert(owner.marks,m)
            end
        end
        local keep,people={},{}
        for _,m in owner.marks do
            if not m.person then table.insert(keep,m) continue end
            local r=records[m.h]
            local on=m.seen>0 and inside(c,m.at,aspect,project)
            if on or t-r.last<1.6 then
                r.rank=(if on then 3 else 0)+r.last
                table.insert(people,r)
            else records[m.h]=nil end
        end
        if #people>96 then table.sort(people,function(a,b) return a.rank>b.rank end) end
        for i,r in people do
            if i<=96 then table.insert(keep,r.m) else records[r.m.h]=nil end
        end
        owner.marks=keep
    end
    local count=#owner.marks
    local starts=0
    for i=1,count do
        if starts>=6 or #pending>=12 then break end
        cursor=cursor%count+1
        local m=owner.marks[cursor]
        if not m.person or m.seen==0 or not vise.native.handle_valid(m.h) then continue end
        local r=records[m.h]
        if r.busy or t-r.checked<0.10 then continue end
        local p=m.at
        if not inside(c,p,aspect,project) then r.clear=false continue end
        local a=c.at
        -- Ignore the queried NPC. Only a completed, unobstructed probe authorizes drawing.
        local id=num("SHAPETEST::START_SHAPE_TEST_LOS_PROBE","v3,v3,i32,h,i32->i32",a[1],a[2],a[3],p[1],p[2],p[3]+0.26,-1,m.h,7)
        starts+=1
        if id and id~=0 then
            r.busy=true
            table.insert(pending,{r=r,id=id,t=t})
        else r.clear=false stats.failed+=1 end
    end
    if t>=stats.next then
        log(string.format("Thermal B3.1 probes clear=%d blocked=%d failed=%d pending=%d",stats.clear,stats.blocked,stats.failed,#pending))
        stats={next=t+5,clear=0,blocked=0,failed=0}
    end
end
function S.report(t)
    local found,clear,blocked=0,0,0
    for _,r in records or {} do
        found+=1
        if S.visible(r.m,t) then clear+=1
        elseif not r.clear and math.abs(t-r.checked)<0.48 then blocked+=1 end
    end
    return string.format("B3.1  TRACK %d  CLEAR %d  BLOCK %d  ERR %d",found,clear,blocked,if stats then stats.failed else 0)
end
return S
