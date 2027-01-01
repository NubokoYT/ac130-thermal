-- Beta 8.6.1. Only the thermal pedestrian overlay uses this state.
local S={}
local CAP=150
local extras=0
local pauseUntil=0
local lastTick,previousTick
local owner, records, pending, tile, scanAt, serial, stats
local hit,point,normal,entity=buffer.create(16),buffer.create(16),buffer.create(16),buffer.create(16)
local tiles={{0,0},{-1,1},{1,-1},{1,1},{-1,-1},{0,1},{0,-1},{1,0},{-1,0}}
local function register(m,t)
    serial+=1
    m.thermalSlot=serial
    records[m.h]={m=m,last=t,checked=-10,issued=t-0.20}
end
local function inside(cam,p,aspect,project)
    local x,y=project(cam,p,aspect)
    return x and x>0 and x<1 and y>0 and y<1
end
-- 0 = hidden, 1 = head, 2 = pelvis, 3 = both samples, 4 = normal pose.
function S.mask(m,t)
    local r=records and records[m.h]
    if not r or r.roof or r.m~=m then return 0 end
    if r.clear and (math.abs(t-r.checked)<0.48 or (r.bridge and t<=r.bridge)) then return 4 end
    if r.parts and math.abs(t-r.partTime)<0.24 then return r.parts end
    return 0
end
function S.visible(m,t)
    return S.mask(m,t)>0
end
function S.update(f,c,aspect,project,find,num,call,active,log,offset,cabin)
    local t=c.t
    if owner~=f.track then
        lastTick=nil previousTick=nil pauseUntil=0 extras=0 owner=f.track records={} pending={} tile=0 scanAt=0 serial=0
        stats={next=t+5,clear=0,blocked=0,failed=0}
    end
    -- A long update gap can age an entire crowd out on the same frame.
    -- Only bridge a single pause, using previously verified records.
    if active and lastTick and t-lastTick>=0.14 and t-lastTick<=0.65 then
        for _,r in records do
            if r.clear and not r.roof and lastTick-r.checked<0.48 and not r.bridge then
                r.bridge=t+math.clamp(14*(lastTick-(previousTick or lastTick)),0.25,0.48)
                r.m.recoveryStart=lastTick
                r.m.recoveryEnd=r.bridge
            end
        end
    end
    previousTick=lastTick
    lastTick=if active then t else nil
    local recheck={}
    local function failed()
        stats.failed+=1
        pauseUntil=t+0.30
    end
    local function missed(r, saturated)
        -- A single invalid result does not mean the entire queue is full.
        if saturated then failed() else stats.failed+=1 end
        -- An inconclusive probe never extends the original clear deadline.
        -- One expedited retry, then return to the normal rotation.
        if not r.missed then r.issued=math.min(r.issued,t-0.32) end
        r.missed=true
    end
    for i=#pending,1,-1 do
        local q=pending[i]
        local ok,status=call("SHAPETEST::GET_SHAPE_TEST_RESULT","i32,buf,buf,buf,buf,b->u32",q.id,hit,point,normal,entity,false)
        if ok and status==1 and t-q.t<0.35 then continue end
        table.remove(pending,i)
        local r=q.r
        local valid=ok and status==2 and t-q.t<0.35
        if q.part then
            extras-=1
            if r.batch~=q.batch or records[r.m.h]~=r then continue end
            if valid and buffer.readi32(hit,0)==0 then
                r.parts=bit32.bor(r.parts or 0,q.part)
                r.partTime=q.t
            elseif not valid then failed() end
            continue
        end
        r.busy=false
        if records[r.m.h]~=r or (r.left and r.left>=q.t) then continue end
        if valid then
            local wasVisible=S.visible(r.m,t)
            r.missed=nil r.bridge=nil
            r.clear=false r.parts=nil r.batch=nil r.retry=nil
            -- Credit up to 100 ms of the completed query's latency.
            -- Failures never refresh this time. A hit still masks immediately.
            r.checked=math.min(t,q.t+0.10)
            r.clear=buffer.readi32(hit,0)==0
            if r.clear then
                stats.clear+=1
            else
                r.m.recoveryEnd=nil
                stats.blocked+=1
                -- Preserve a short opportunity to sample the exposed joints when
                -- another pedestrian used the last free probe this tick.
                if wasVisible and offset and active and buffer.readi32(entity,0)==0 then
                    r.retry=t+0.10
                    -- Revisit a just-lost torso promptly, within the same budget.
                    r.issued=math.min(r.issued,t-0.064)
                end
            end
        elseif r.bridge and q.t<t-0.35 and r.bridge>=t then
            -- Results that timed out during a stall should not throttle fresh probes.
            r.issued=q.t
        else missed(r) end
    end
    if not active then records={} scanAt=0 return end
    local live={}
    for _,m in owner.marks do
        if m.person then
            live[m.h]=true
            if not records[m.h] or records[m.h].m~=m then register(m,t) end
        end
    end
    for h in records do if not live[h] then records[h]=nil end end
    if t>=scanAt then
        scanAt=t+0.060
        tile=tile%#tiles+1
        local v=tiles[tile]
        local slope=math.tan(math.rad(c.fov)*0.5)
        local pitch,yaw=c.pitch,c.yaw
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
        find(f,1,pos,math.clamp(depth*slope*0.46*math.sqrt(aspect^2+1/math.max(0.08,sp*sp)),32,240),CAP,list)
        for _,item in list do
            local h=item.h
            if records[h] then
                records[h].last=t
                records[h].m.scanAt=t
                records[h].m.scanPosition=item.scanPosition
            else
                local m={h=h,person=true,seen=0,at={0,0,0},v={0,0,0},t=-1}
                register(m,t)
                records[h].position=item.scanPosition
                m.scanAt=t
                m.scanPosition=item.scanPosition
                table.insert(owner.marks,m)
            end
        end
        local keep,people={},{}
        for _,m in owner.marks do
            if not m.person then table.insert(keep,m) continue end
            local r=records[m.h]
            -- Rank new arrivals using the position already read during discovery.
            local pos=if m.scanAt==t and m.scanPosition then m.scanPosition elseif m.seen>0 then m.at else r.position
            local on=pos and inside(c,pos,aspect,project)
            if on or t-r.last<1.6 then
                -- Stable ties keep the same people during overlapping tile scans.
                r.rank=if on then (if S.visible(m,t) then 4 elseif m.seen>0 then 3 else 2) else math.clamp(1-(t-r.last)/1.6,0,1)
                table.insert(people,r)
            else records[m.h]=nil end
        end
        if #people>CAP then table.sort(people,function(a,b) return if a.rank==b.rank then a.m.thermalSlot<b.m.thermalSlot else a.rank>b.rank end) end
        for i,r in people do
            if i<=CAP then
                local m=r.m
                if m.seen==0 and m.scanPosition then
                    -- Let discovery and the first cover probe share a tick.
                    m.at,m.t,m.seen=m.scanPosition,t,1
                end
                table.insert(keep,m)
            else records[r.m.h]=nil end
        end
        owner.marks=keep
    end
    -- Schedule by elapsed time per person. Reordering marks or adding vehicles
    -- must never reset the visibility refresh cycle.
    local due={}
    local inView=0
    for _,m in owner.marks do
        if not m.person or m.seen==0 then continue end
        local r=records[m.h]
        if not inside(c,m.at,aspect,project) then r.clear=false r.parts=nil r.batch=nil r.retry=nil r.left=t m.recoveryEnd=nil continue end
        if r.retry and offset and t<=r.retry and not r.busy then table.insert(recheck,r) end
        inView+=1
        if not r.busy and t-r.issued>=0.050-0.0001 then
            -- Give existing highlights a small lead without starving new arrivals.
            r.priority=r.issued-(if r.clear then 0.035 else 0)
            table.insert(due,r)
        end
    end
    table.sort(due,function(a,b)
        return if a.priority==b.priority then a.m.thermalSlot<b.m.thermalSlot else a.priority<b.priority
    end)
    -- Keep light scenes at six starts. Target a sweep in roughly six updates
    -- and limit bursts to 24 starts.
    local budget=math.clamp(math.ceil(inView/6),6,24)
    -- Allow three batches in flight for slow results. Back off on errors.
    local capacity=budget*(if t<pauseUntil then 2 else 3)
    local reserve=0
    if #recheck>0 and t>=pauseUntil and extras<3 then
        reserve=if inView>72 then 1 else 2
    end
    local starts=0
    local examined=0
    for _,r in due do
        if starts>=budget-reserve or #pending>=capacity-reserve or examined>=budget*2 then break end
        examined+=1
        local m=r.m
        if not vise.native.handle_valid(m.h) then r.clear=false r.parts=nil r.batch=nil r.retry=nil continue end
        r.issued=t
        if cabin and (not r.nextSeat or t>=r.nextSeat) then
            local closed,unknown,rider=cabin(m.h,call)
            -- A failed seat query must not clear a previously confirmed roof.
            if closed~=nil then r.roof=closed r.rider=rider==true end
            r.unknown=unknown
            r.nextSeat=t+(if unknown then 0.05 else 0.10)+0.004*(m.thermalSlot%7)
        end
        if r.roof then
            r.clear=false r.parts=nil r.batch=nil r.retry=nil r.checked=-10 m.recoveryEnd=nil
            continue
        end
        local p=m.at
        local a=c.at
        -- Follow the actual torso when seated or leaning, including riders.
        local x,y,z=p[1],p[2],p[3]+0.26
        if offset then
            local head,hip=offset(m,t,1),offset(m,t,2)
            if head and hip then
                x=p[1]+head[1]*.72+hip[1]*.28
                y=p[2]+head[2]*.72+hip[2]*.28
                z=p[3]+head[3]*.72+hip[3]*.28
            end
        end
        -- Ignore the queried NPC. Only a completed, unobstructed probe authorizes drawing.
        local id=num("SHAPETEST::START_SHAPE_TEST_LOS_PROBE","v3,v3,i32,h,i32->i32",a[1],a[2],a[3],x,y,z,-1,m.h,0)
        starts+=1
        if id and id~=0 then
            r.busy=true
            table.insert(pending,{r=r,id=id,t=t})
        else missed(r,true) break end
    end
    -- At most one newly obstructed pose per tick. Never carry a full
    -- silhouette over a blocked result. Sample real joints independently.
    for _,r in recheck do
        if t<pauseUntil or extras>=3 or starts>=budget or #pending>=capacity then break end
        local m=r.m
        if not r.retry or r.roof or records[m.h]~=r or r.left==t or r.busy or not vise.native.handle_valid(m.h) then continue end
        local a,p=c.at,m.at
        local batch={}
        r.retry=nil
        r.batch=batch
        for i=1,2 do
            local part=if r.hipFirst then 3-i else i
            if starts>=budget or #pending>=capacity then break end
            local d=offset(m,t,part)
            if not d then continue end
            local id=num("SHAPETEST::START_SHAPE_TEST_LOS_PROBE","v3,v3,i32,h,i32->i32",a[1],a[2],a[3],p[1]+d[1],p[2]+d[2],p[3]+d[3],-1,m.h,0)
            starts+=1
            if id and id~=0 then
                extras+=1
                table.insert(pending,{r=r,id=id,t=t,batch=batch,part=part})
            else failed() break end
        end
        r.hipFirst=not r.hipFirst
        break
    end
    if t>=stats.next then
        log(string.format("Thermal B8.4 probes clear=%d blocked=%d failed=%d pending=%d",stats.clear,stats.blocked,stats.failed,#pending))
        stats={next=t+5,clear=0,blocked=0,failed=0}
    end
end
function S.report(t)
    local shown,riders,stale=0,0,0
    local found,clear,blocked,partial,roof,unknown,fallback=0,0,0,0,0,0,0
    for _,r in records or {} do
        found+=1
        if r.unknown then unknown+=1 end
        if r.roof then if r.unknown then fallback+=1 else roof+=1 end continue end
        local mask=S.mask(r.m,t)
        if r.rider and r.left~=t and math.abs(t-r.issued)<.5 then
            riders+=1
            if mask==4 then shown+=1 end
        end
        if r.clear and mask==0 then stale+=1 end
        if mask==4 then clear+=1 elseif mask>0 then partial+=1
        elseif not r.clear and math.abs(t-r.checked)<0.48 then blocked+=1 end
    end
    return string.format("B8.4  TRACK %d/%d  CLEAR %d  PART %d  BLOCK %d  ROOF %d  FALL %d  UNK %d  ERR %d EXP %d BIKE %d/%d",found,CAP,clear,partial,blocked,roof,fallback,unknown,if stats then stats.failed else 0,stale,shown,riders)
end
return S
