-- Thermal overlay only. Unknown vehicle types keep ordinary visibility checks.
local Cabin={}
function Cabin.closed(h,call)
    local ok,seated=call("PED::IS_PED_IN_ANY_VEHICLE","h,b->b",h,false)
    if not ok then return false,true end
    if not seated then return false end
    local valid,v=call("PED::GET_VEHICLE_PED_IS_IN","h,b->h",h,false)
    if not valid or not v or not vise.native.handle_valid(v) then return false,true end
    local known,model=call("ENTITY::GET_ENTITY_MODEL","h->u64",v)
    if not known or not model then return false,true end
    local classified,car=call("VEHICLE::IS_THIS_MODEL_A_CAR","u64->b",tostring(model))
    if not classified then return false,true end
    if not car then return false end
    -- VISE vehicle customization catalog. Some hosts lack the symbolic aliases.
    local convOK,conv=call("0x4393C2F18484220C","h,b->b",v,false) -- IS_VEHICLE_A_CONVERTIBLE
    if convOK and conv then
        local stateOK,state=call("0xB0FD0B996326BA85","h->u32",v) -- GET_CONVERTIBLE_ROOF_STATE
        -- VISE roof state 2 means fully lowered. Keep the ordinary check for unknown states.
        if not stateOK or type(state)~="number" or state>3 then return false,true end
        return state~=2
    end
    local roofOK,roof=call("0x1D786AA96BCE2FAF","h->b",v) -- DOES_VEHICLE_HAVE_ROOF
    if roofOK and roof==false then return false end
    if not roofOK or roof~=true then return false,true end
    return true,not convOK
end
return Cabin
