-- Thermal overlay only. Hide unresolved seated occupants unless a bike is confirmed.
local Cabin={}
function Cabin.closed(h,call)
    local ok,seated=call("PED::IS_PED_IN_ANY_VEHICLE","h,b,b,b->b",h,false,false,false)
    if not ok or type(seated)~="boolean" then return nil,true end
    if not seated then return false end
    local function unresolved()
        local bikeOK,bike=call("0x94C74948338D2A83","h->b",h)
        return not (bikeOK and bike==true),true
    end
    local valid,v=call("PED::GET_VEHICLE_PED_IS_IN","h,b->h",h,false)
    if not valid or not v or not vise.native.handle_valid(v) then
        valid,v=call("0xE5D157829F6B52FE","h,b->h",h,false)
        if not valid or not v or not vise.native.handle_valid(v) then return unresolved() end
    end
    local known,model=call("ENTITY::GET_ENTITY_MODEL","h->u64",v)
    if not known or not model then return unresolved() end
    local classified,car=call("VEHICLE::IS_THIS_MODEL_A_CAR","u64->b",tostring(model))
    if not classified then classified,car=call("0x6241EB3F464A92E9","u64->b",tostring(model)) end
    if not classified or type(car)~="boolean" then return unresolved() end
    if not car then
        -- A non-car can still have a closed cabin. Keep exposed riders visible.
        local bikeOK,bike=call("0x94C74948338D2A83","h->b",h)
        if bikeOK and bike==true then return false end
        local okRoof,covered=call("0x1D786AA96BCE2FAF","h->b",v)
        if okRoof and type(covered)=="boolean" then return covered end
        return false,true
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
