-- Thermal overlay only. Hide unresolved seated occupants unless an open seat is confirmed.
local Cabin={}
local buses,watercraft={},{}
if type(vise.joaat)=="function" then
    for _,name in {"bus","coach","airbus","tourbus","rentalbus","pbus","pbus2"} do
        local ok,key=pcall(vise.joaat,name)
        if ok and key then buses[tostring(key)]=true end
    end
    for _,name in {"seashark","seashark2","seashark3","jetski"} do
        local ok,key=pcall(vise.joaat,name)
        if ok and key then watercraft[tostring(key)]=true end
    end
end
function Cabin.closed(h,call)
    local ok,seated=call("PED::IS_PED_IN_ANY_VEHICLE","h,b,b,b->b",h,false,false,false)
    if not ok or type(seated)~="boolean" then return nil,true end
    if not seated then return false end
    -- Check the person before classifying the mount. Some hosts only resolve the hash.
    local bikeOK,bike=call("PED::IS_PED_ON_ANY_BIKE","h->b",h)
    if not bikeOK or bike~=true then
        bikeOK,bike=call("0x94C74948338D2A83","h->b",h)
    end
    if bikeOK and bike==true then return false,false,true end
    -- Permit a visibility probe for passengers on deck. The probe still
    -- checks the vessel itself, including hull and wheelhouse.
    local function unresolved()
        local ok,boat=call("PED::IS_PED_IN_ANY_BOAT","h->b",h)
        if ok and boat==true then return false,false,false end
        return true,true,false
    end
    local valid,v=call("PED::GET_VEHICLE_PED_IS_IN","h,b->h",h,false)
    if not valid or not v or not vise.native.handle_valid(v) then
        valid,v=call("0xE5D157829F6B52FE","h,b->h",h,false)
        if not valid or not v or not vise.native.handle_valid(v) then return unresolved() end
    end
    local known,model=call("ENTITY::GET_ENTITY_MODEL","h->u64",v)
    if not known or not model then return unresolved() end
    if buses[tostring(model)] then return true,false end
    if watercraft[tostring(model)] then return false,false,false end
    local boatOK,boat=call("VEHICLE::IS_THIS_MODEL_A_BOAT","u64->b",tostring(model))
    if boatOK and boat==true then return false,false,false end
    local classified,car=call("VEHICLE::IS_THIS_MODEL_A_CAR","u64->b",tostring(model))
    if not classified then classified,car=call("0x6241EB3F464A92E9","u64->b",tostring(model)) end
    if not classified or car~=true then
        local available,isBike=call("VEHICLE::IS_THIS_MODEL_A_BIKE","u64->b",tostring(model))
        if available and isBike==true then return false,false,true end
        if not classified or car~=false then return unresolved() end
        -- Never infer an open cabin from an unknown non-car or missing roof query.
        return unresolved()
    end
    -- VISE vehicle customization catalog. Some hosts lack the symbolic aliases.
    local convOK,conv=call("0x4393C2F18484220C","h,b->b",v,false) -- IS_VEHICLE_A_CONVERTIBLE
    if convOK and conv then
        local stateOK,state=call("0xB0FD0B996326BA85","h->u32",v) -- GET_CONVERTIBLE_ROOF_STATE
        -- VISE roof state 2 means fully lowered. Treat unknown car roofs as closed.
        if not stateOK or type(state)~="number" or state>3 then return true,true end
        return state~=2
    end
    local roofOK,roof=call("0x1D786AA96BCE2FAF","h->b",v) -- DOES_VEHICLE_HAVE_ROOF
    if roofOK and roof==false then return false end
    if not roofOK or roof~=true then return true,true end
    return true,not convOK
end
return Cabin
