/**
 * Copyright 2014-2027 the HtmlGoBoard project authors.
 * All rights reserved.
 * Project  WebSDK
 * Author   Ilya Kirillov
 * Date     18.11.14
 * Time     0:32
 */

function CMove(Value, Type)
{
    this.m_nValue = Value;
    this.m_nType  = Type;
}

CMove.prototype.Get_X     = function() {var oPos = Common_ValuetoXY(this.m_nValue); return oPos.X;};
CMove.prototype.Get_Y     = function() {var oPos = Common_ValuetoXY(this.m_nValue); return oPos.Y;};
CMove.prototype.Get_Value = function() { return this.m_nValue; };
CMove.prototype.Get_Type  = function() { return this.m_nType;  };
CMove.prototype.Set_Value = function(Value) {this.m_nValue = Value;};
CMove.prototype.Set_Type  = function(Type) {this.m_nType = Type;};
CMove.prototype.Copy = function()
{
	return new CMove(this.m_nValue, this.m_nType);
};
CMove.prototype.Is_Pass = function()
{
	if (BOARD_EMPTY !== this.m_nType && 0 === this.m_nValue)
		return true;

	return false;
};
